import test from "node:test";
import assert from "node:assert/strict";
import worker, { normalizePakistanPhone, randomOtp } from "./src/index.js";

const ORIGIN = "https://example-rogo.web.app";
const configuredEnv = {
  APP_ORIGIN: ORIGIN,
  OTP_HMAC_SECRET: "test-only-secret-that-is-long-enough-for-tests-123",
  SMS_GATEWAY_API_KEY: "test-only-key",
  DB: {}
};

async function request(path, { method = "POST", origin = ORIGIN, body, contentType = "application/json" } = {}) {
  const headers = new Headers();
  if (origin !== null) headers.set("Origin", origin);
  if (contentType) headers.set("content-type", contentType);
  return worker.fetch(new Request("https://otp.example" + path, {
    method,
    headers,
    body: method === "GET" || method === "OPTIONS" ? undefined : body
  }), configuredEnv);
}

test("normalizes Pakistani mobile numbers while accepting leading zero", () => {
  assert.equal(normalizePakistanPhone("03416994240"), "+923416994240");
  assert.equal(normalizePakistanPhone("+923416994240"), "+923416994240");
  assert.equal(normalizePakistanPhone("923416994240"), "+923416994240");
});

test("rejects invalid and non-mobile Pakistani numbers", () => {
  for (const value of ["", "0312345678", "02112345678", "+12025550123", "0341699424x"]) {
    assert.equal(normalizePakistanPhone(value), null);
  }
});

test("generates six digit OTP strings including leading zeroes", () => {
  for (let i = 0; i < 500; i++) assert.match(randomOtp(), /^\\d{6}$/);
});

test("rejects unapproved origins and non-POST methods", async () => {
  const blocked = await request("/otp/request", { origin: "https://attacker.example", body: "{}" });
  assert.equal(blocked.status, 403);
  const method = await request("/otp/request", { method: "GET" });
  assert.equal(method.status, 405);
});

test("handles preflight only for the configured app origin", async () => {
  const response = await request("/otp/request", { method: "OPTIONS" });
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("access-control-allow-origin"), ORIGIN);
});

test("rejects invalid content types and malformed JSON", async () => {
  const type = await request("/otp/request", { contentType: "text/plain", body: "{}" });
  assert.equal(type.status, 400);
  const malformed = await request("/otp/request", { body: "{" });
  assert.equal(malformed.status, 400);
});

test("rejects oversized request bodies before parsing", async () => {
  const response = await request("/otp/request", { body: JSON.stringify({ phone: "0".repeat(3000) }) });
  assert.equal(response.status, 413);
});

test("rejects invalid phone numbers before accessing the database", async () => {
  const response = await request("/otp/request", { body: JSON.stringify({ phone: "12345" }) });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, "invalid_pakistan_number");
});
