import test from "node:test";
import assert from "node:assert/strict";
import worker, { firebaseCustomToken, normalizePakistanPhone, randomOtp } from "./src/index.js";
import { generateKeyPairSync, verify as verifySignature } from "node:crypto";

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

test("applies no-cache and browser security headers to API errors", async () => {
  const response = await request("/otp/request", { contentType: "text/plain", body: "{}" });
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("pragma"), "no-cache");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("x-frame-options"), "DENY");
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  assert.match(response.headers.get("content-security-policy"), /default-src 'none'/);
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

test("requires the exact application/json media type", async () => {
  for (const contentType of ["application/jsonp", "text/application/json", "application/jsonx"]) {
    const response = await request("/otp/request", { contentType, body: "{}" });
    assert.equal(response.status, 400, contentType);
    assert.equal((await response.json()).error, "invalid_request");
  }
  const valid = await request("/otp/request", { contentType: "application/json; charset=utf-8", body: "{}" });
  assert.equal(valid.status, 400); // Valid media type reaches normal phone validation.
  assert.equal((await valid.json()).error, "invalid_pakistan_number");
});

test("rejects oversized request bodies before parsing", async () => {
  const response = await request("/otp/request", { body: JSON.stringify({ phone: "0".repeat(3000) }) });
  assert.equal(response.status, 413);
});

test("accepts a valid numeric Content-Length header", async () => {
  const response = await worker.fetch(new Request("https://otp.example/otp/request", {
    method: "POST",
    headers: { Origin: ORIGIN, "content-type": "application/json", "content-length": "15" },
    body: JSON.stringify({ phone: "bad" })
  }), configuredEnv);
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, "invalid_pakistan_number");
});

test("rejects a malformed Content-Length header", async () => {
  const response = await worker.fetch(new Request("https://otp.example/otp/request", {
    method: "POST",
    headers: { Origin: ORIGIN, "content-type": "application/json", "content-length": "2x" },
    body: "{}"
  }), configuredEnv);
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, "invalid_json");
});

test("rejects oversized streamed bodies even when Content-Length is absent", async () => {
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(1500));
      controller.enqueue(new Uint8Array(1500));
      controller.close();
    }
  });
  const response = await worker.fetch(new Request("https://otp.example/otp/request", {
    method: "POST",
    headers: { Origin: ORIGIN, "content-type": "application/json" },
    body,
    duplex: "half"
  }), configuredEnv);
  assert.equal(response.status, 413);
  assert.equal((await response.json()).error, "request_too_large");
});

test("rejects invalid UTF-8 request bodies safely", async () => {
  const body = new Uint8Array([0xc3, 0x28]);
  const response = await worker.fetch(new Request("https://otp.example/otp/request", {
    method: "POST",
    headers: { Origin: ORIGIN, "content-type": "application/json" },
    body
  }), configuredEnv);
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, "invalid_json");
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
  assert.equal(verifySignature("RSA-SHA256", Buffer.from(header + "." + payload), publicKey, Buffer.from(signature, "base64url")), true);
  assert.equal(claims.uid, "phone_" + "a".repeat(48));
  assert.equal(claims.phone_verified, true);
  assert.equal(claims.phone_e164, "+923416994240");
  assert.equal(claims.claims, undefined);
  assert.ok(signature.length > 100);
});


class MemoryD1 {
  constructor() {
    this.codes = [];
    this.verified = [];
    this.requests = [];
  }
  prepare(sql) {
    const db = this;
    let values = [];
    const statement = {
      bind(...args) { values = args; return statement; },
      async first() {
        const s = sql.replace(/\\s+/g, " ").trim().toLowerCase();
        if (s.startsWith("select created_at from otp_request_log")) {
          return db.requests.filter(x => x.phone_hash === values[0]).sort((a,b) => b.created_at-a.created_at)[0] || null;
        }
        if (s.startsWith("select count(*) as n from otp_request_log")) {
          const [key, since] = values;
          const field = s.includes("ip_hash") ? "ip_hash" : "phone_hash";
          return { n: db.requests.filter(x => x[field] === key && x.created_at > since).length };
        }
        if (s.startsWith("select id, code_hash, expires_at, attempts, used from otp_codes")) {
          return db.codes.filter(x => x.phone_hash === values[0]).sort((a,b) => b.created_at-a.created_at)[0] || null;
        }
        if (s.startsWith("select phone_hash from verified_phones")) {
          return db.verified.find(x => x.proof_hash === values[0] && x.consumed === 0 && x.expires_at >= values[1]) || null;
        }
        return null;
      },
      async run() {
        const s = sql.replace(/\\s+/g, " ").trim().toLowerCase();
        if (s.startsWith("delete from otp_codes where expires_at")) {
          const before = db.codes.length; db.codes = db.codes.filter(x => x.expires_at >= values[0]); return { meta: { changes: before-db.codes.length } };
        }
        if (s.startsWith("delete from otp_codes where phone_hash")) {
          const before = db.codes.length; db.codes = db.codes.filter(x => x.phone_hash !== values[0]); return { meta: { changes: before-db.codes.length } };
        }
        if (s.startsWith("delete from otp_codes where id")) {
          const before = db.codes.length; db.codes = db.codes.filter(x => x.id !== values[0]); return { meta: { changes: before-db.codes.length } };
        }
        if (s.startsWith("delete from verified_phones")) {
          const before = db.verified.length;
          db.verified = db.verified.filter(x => !(x.expires_at < values[0] || (x.consumed === 1 && x.created_at < values[1])));
          return { meta: { changes: before-db.verified.length } };
        }
        if (s.startsWith("delete from otp_request_log")) {
          const before = db.requests.length; db.requests = db.requests.filter(x => x.created_at >= values[0]); return { meta: { changes: before-db.requests.length } };
        }
        if (s.startsWith("insert into otp_request_log")) {
          const [id, phone_hash, ip_hash, created_at, cooldownPhone, cooldownSince, quotaPhone, daySince, quotaIp, hourSince] = values;
          const allowed = !db.requests.some(x => x.phone_hash === cooldownPhone && x.created_at > cooldownSince)
            && db.requests.filter(x => x.phone_hash === quotaPhone && x.created_at > daySince).length < 5
            && db.requests.filter(x => x.ip_hash === quotaIp && x.created_at > hourSince).length < 20;
          if (allowed) db.requests.push({ id, phone_hash, ip_hash, created_at });
          return { meta: { changes: allowed ? 1 : 0 } };
        }
        if (s.startsWith("insert into otp_codes")) {
          const [id, phone_hash, ip_hash, code_hash, created_at, expires_at] = values;
          db.codes.push({ id, phone_hash, ip_hash, code_hash, created_at, expires_at, attempts: 0, used: 0 });
          return { meta: { changes: 1 } };
        }
        if (s.startsWith("update otp_codes set attempts = attempts + 1")) {
          const row = db.codes.find(x => x.id === values[0] && x.used === 0 && x.attempts < 5 && x.expires_at >= values[1]);
          if (row) row.attempts++;
          return { meta: { changes: row ? 1 : 0 } };
        }
        if (s.startsWith("update otp_codes set used = 1")) {
          const row = db.codes.find(x => x.id === values[0] && x.used === 0 && x.attempts < 5 && x.expires_at >= values[1]);
          if (row) row.used = 1;
          return { meta: { changes: row ? 1 : 0 } };
        }
        if (s.startsWith("insert into verified_phones")) {
          const [proof_hash, phone_hash, created_at, expires_at] = values;
          db.verified.push({ proof_hash, phone_hash, created_at, expires_at, consumed: 0 });
          return { meta: { changes: 1 } };
        }
        if (s.startsWith("update verified_phones set consumed = 1")) {
          const row = db.verified.find(x => x.proof_hash === values[0] && x.consumed === 0 && x.expires_at >= values[1]);
          if (row) row.consumed = 1;
          return { meta: { changes: row ? 1 : 0 } };
        }
        throw new Error("Unhandled test SQL: " + s);
      }
    };
    return statement;
  }
}

async function callWorker(path, body, env) {
  return worker.fetch(new Request("https://otp.example" + path, {
    method: "POST",
    headers: { Origin: ORIGIN, "content-type": "application/json", "CF-Connecting-IP": "198.51.100.10" },
    body: JSON.stringify(body)
  }), env);
}

test("D1 integration: queues OTP, verifies it, and consumes proof only once", async () => {
  const db = new MemoryD1();
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const pem = privateKey.export({ type: "pkcs8", format: "pem" });
  const env = {
    ...configuredEnv, DB: db,
    FIREBASE_CLIENT_EMAIL: "firebase-admin@example.iam.gserviceaccount.com",
    FIREBASE_PROJECT_ID: "online-rishta-earning",
    FIREBASE_PRIVATE_KEY: pem.replace(/\\n/g, "\\\\n")
  };
  const originalFetch = globalThis.fetch;
  let deliveredOtp = null;
  globalThis.fetch = async (_url, options) => {
    const sms = JSON.parse(options.body);
    deliveredOtp = sms.text.match(/(\d{6})/)[1];
    return new Response("{}", { status: 202 });
  };
  try {
    const sent = await callWorker("/otp/request", { phone: "03416994240" }, env);
    assert.equal(sent.status, 202);
    assert.equal((await sent.json()).delivery, "queued");
    assert.match(deliveredOtp, /^\d{6}$/);

    const cooldown = await callWorker("/otp/request", { phone: "03416994240" }, env);
    assert.equal(cooldown.status, 429);

    const verified = await callWorker("/otp/verify", { phone: "03416994240", code: deliveredOtp }, env);
    assert.equal(verified.status, 200);
    const proof = (await verified.json()).proof;
    assert.match(proof, /^[a-f0-9]{64}$/);

    const consumed = await callWorker("/otp/consume", { phone: "03416994240", proof }, env);
    assert.equal(consumed.status, 200);
    const result = await consumed.json();
    assert.equal(result.phone, "+923416994240");
    assert.ok(result.customToken.split(".").length === 3);

    const replay = await callWorker("/otp/consume", { phone: "03416994240", proof }, env);
    assert.equal(replay.status, 400);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("D1 integration: rejects wrong OTP and caps attempts", async () => {
  const db = new MemoryD1();
  const env = { ...configuredEnv, DB: db };
  const originalFetch = globalThis.fetch;
  let deliveredOtp = null;
  globalThis.fetch = async (_url, options) => {
    deliveredOtp = JSON.parse(options.body).text.match(/(\d{6})/)[1];
    return new Response("{}", { status: 202 });
  };
  try {
    const sent = await callWorker("/otp/request", { phone: "03416994240" }, env);
    assert.equal(sent.status, 202);
    const wrongOtp = deliveredOtp === "000000" ? "000001" : "000000";
    for (let i = 0; i < 5; i++) {
      const response = await callWorker("/otp/verify", { phone: "03416994240", code: wrongOtp }, env);
      assert.equal(response.status, 400);
    }
    assert.equal(db.codes[0].attempts, 5);
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test("D1 integration: removes pending OTP when SMS provider rejects delivery", async () => {
  const db = new MemoryD1();
  const env = { ...configuredEnv, DB: db };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response("rejected", { status: 400 });
  try {
    const response = await callWorker("/otp/request", { phone: "03416994240" }, env);
    assert.equal(response.status, 502);
    assert.equal((await response.json()).error, "sms_provider_rejected");
    assert.equal(db.codes.length, 0);
    // The request log intentionally remains to enforce the resend cooldown.
    assert.equal(db.requests.length, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test("D1 integration: rejects an OTP after its two-minute expiry", async () => {
  const db = new MemoryD1();
  const env = { ...configuredEnv, DB: db };
  const originalFetch = globalThis.fetch;
  let deliveredOtp = null;
  globalThis.fetch = async (_url, options) => {
    deliveredOtp = JSON.parse(options.body).text.match(/(\d{6})/)[1];
    return new Response("{}", { status: 202 });
  };
  try {
    const sent = await callWorker("/otp/request", { phone: "03416994240" }, env);
    assert.equal(sent.status, 202);
    db.codes[0].expires_at = Date.now() - 1;
    const expired = await callWorker("/otp/verify", { phone: "03416994240", code: deliveredOtp }, env);
    assert.equal(expired.status, 400);
    assert.equal((await expired.json()).error, "invalid_or_expired_code");
    assert.equal(db.verified.length, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("D1 integration: verified proof is bound to the exact phone number", async () => {
  const db = new MemoryD1();
  const env = { ...configuredEnv, DB: db };
  const originalFetch = globalThis.fetch;
  let deliveredOtp = null;
  globalThis.fetch = async (_url, options) => {
    deliveredOtp = JSON.parse(options.body).text.match(/(\d{6})/)[1];
    return new Response("{}", { status: 202 });
  };
  try {
    const sent = await callWorker("/otp/request", { phone: "03416994240" }, env);
    assert.equal(sent.status, 202);
    const verified = await callWorker("/otp/verify", { phone: "03416994240", code: deliveredOtp }, env);
    assert.equal(verified.status, 200);
    const proof = (await verified.json()).proof;
    const wrongPhone = await callWorker("/otp/consume", { phone: "03001234567", proof }, env);
    assert.equal(wrongPhone.status, 400);
    assert.equal((await wrongPhone.json()).error, "proof_invalid_or_expired");
    assert.equal(db.verified[0].consumed, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test("D1 integration: preserves verified proof when Firebase token signing fails", async () => {
  const db = new MemoryD1();
  const env = {
    ...configuredEnv,
    DB: db,
    FIREBASE_CLIENT_EMAIL: "firebase-admin@example.iam.gserviceaccount.com",
    FIREBASE_PROJECT_ID: "online-rishta-earning",
    FIREBASE_PRIVATE_KEY: "invalid-private-key"
  };
  const originalFetch = globalThis.fetch;
  let deliveredOtp = null;
  globalThis.fetch = async (_url, options) => {
    deliveredOtp = JSON.parse(options.body).text.match(/(\\d{6})/)[1];
    return new Response("{}", { status: 202 });
  };
  try {
    assert.equal((await callWorker("/otp/request", { phone: "03416994240" }, env)).status, 202);
    const verified = await callWorker("/otp/verify", { phone: "03416994240", code: deliveredOtp }, env);
    assert.equal(verified.status, 200);
    const proof = (await verified.json()).proof;
    const failed = await callWorker("/otp/consume", { phone: "03416994240", proof }, env);
    assert.equal(failed.status, 503);
    assert.equal((await failed.json()).error, "firebase_token_unavailable");
    assert.equal(db.verified[0].consumed, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("D1 integration: verified proof expires before Firebase token can be minted", async () => {
  const db = new MemoryD1();
  const env = { ...configuredEnv, DB: db, FIREBASE_CLIENT_EMAIL: "firebase-admin@example.iam.gserviceaccount.com", FIREBASE_PROJECT_ID: "online-rishta-earning", FIREBASE_PRIVATE_KEY: "not-used-for-expired-proof" };
  const originalFetch = globalThis.fetch;
  let deliveredOtp = null;
  globalThis.fetch = async (_url, options) => {
    deliveredOtp = JSON.parse(options.body).text.match(/(\d{6})/)[1];
    return new Response("{}", { status: 202 });
  };
  try {
    assert.equal((await callWorker("/otp/request", { phone: "03416994240" }, env)).status, 202);
    const verified = await callWorker("/otp/verify", { phone: "03416994240", code: deliveredOtp }, env);
    assert.equal(verified.status, 200);
    const proof = (await verified.json()).proof;
    db.verified[0].expires_at = Date.now() - 1;
    const expired = await callWorker("/otp/consume", { phone: "03416994240", proof }, env);
    assert.equal(expired.status, 400);
    assert.equal((await expired.json()).error, "proof_invalid_or_expired");
    assert.equal(db.verified[0].consumed, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("rejects JSON arrays and null instead of treating them as OTP request objects", async () => {
  for (const body of ["[]", "null", '"phone"']) {
    const response = await request("/otp/request", { body });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error, "invalid_request");
  }
});
