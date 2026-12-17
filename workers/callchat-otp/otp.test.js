import test from "node:test";
import assert from "node:assert/strict";
import worker, { firebaseCustomToken, normalizePakistanPhone, randomOtp } from "./src/index.js";
import { createPublicKey, generateKeyPairSync, verify as verifySignature } from "node:crypto";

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
  for (let i = 0; i < 500; i++) assert.match(randomOtp(), /^\d{6}$/);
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
test("returns a safe configuration error when backend bindings are missing", async () => {
  const response = await worker.fetch(new Request("https://otp.example/otp/request", {
    method: "POST",
    headers: { Origin: ORIGIN, "content-type": "application/json" },
    body: JSON.stringify({ phone: "03416994240" })
  }), { APP_ORIGIN: ORIGIN });
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error, "server_not_configured");
});

test("does not reveal internal errors for an unknown OTP endpoint", async () => {
  const response = await request("/otp/unknown", { body: JSON.stringify({ phone: "03416994240" }) });
  assert.equal(response.status, 404);
  assert.equal((await response.json()).error, "not_found");
});


test("Firebase custom token is correctly signed and carries verified phone claims at the top level", async () => {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const pem = privateKey.export({ type: "pkcs8", format: "pem" });
  const token = await firebaseCustomToken({
    FIREBASE_CLIENT_EMAIL: "firebase-admin@example.iam.gserviceaccount.com",
    FIREBASE_PROJECT_ID: "rogo-test-project",
    FIREBASE_PRIVATE_KEY: pem.replace(/\n/g, "\\n")
  }, "+923416994240", "a".repeat(64));
  const [header, payload, signature] = token.split(".");
  assert.equal(header, Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url"));
  const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  assert.equal(claims.iss, "firebase-admin@example.iam.gserviceaccount.com");
  assert.equal(claims.sub, claims.iss);
  assert.equal(claims.aud, "https://identitytoolkit.googleapis.com/google.identitytoolkit.v1.IdentityToolkit");
  assert.ok(claims.exp > claims.iat);
  assert.equal(verifySignature("RSA-SHA256", Buffer.from(header + "." + payload), createPublicKey(publicKey), Buffer.from(signature, "base64url")), true);
  assert.equal(claims.uid, "phone_" + "a".repeat(48));
  assert.equal(claims.phone_verified, true);
  assert.equal(claims.phone_e164, "+923416994240");
  assert.equal(claims.claims, undefined);
  assert.ok(signature.length > 100);
});
