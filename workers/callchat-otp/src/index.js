const securityHeaders = {
  "cache-control": "no-store",
  "pragma": "no-cache",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "no-referrer",
  "content-security-policy": "default-src 'none'; frame-ancestors 'none'",
  "permissions-policy": "camera=(), microphone=(), geolocation=()"
};

const json = (data, status = 200, origin = "*") => new Response(JSON.stringify(data), {
  status,
  headers: {
    ...securityHeaders,
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "vary": "Origin"
  }
});

export function normalizePakistanPhone(value) {
  const digits = String(value || "").replace(/[\s()-]/g, "");
  if (/^03\d{9}$/.test(digits)) return "+92" + digits.slice(1);
  if (/^923\d{9}$/.test(digits)) return "+" + digits;
  if (/^\+923\d{9}$/.test(digits)) return digits;
  return null;
}

function constantTimeEqual(left, right) {
  if (typeof left !== "string" || typeof right !== "string" || left.length !== right.length) return false;
  let difference = 0;
  for (let i = 0; i < left.length; i++) difference |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return difference === 0;
}

async function hmac(secret, value) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const bytes = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map(x => x.toString(16).padStart(2, "0")).join("");
}

export function randomOtp() {
  // Rejection sampling avoids modulo bias.
  const limit = Math.floor(0x100000000 / 1000000) * 1000000;
  const bytes = new Uint32Array(1);
  let value;
  do {
    crypto.getRandomValues(bytes);
    value = bytes[0];
  } while (value >= limit);
  return String(value % 1000000).padStart(6, "0");
}

export async function firebaseCustomToken(env, phone, phoneHash) {
  const email = env.FIREBASE_CLIENT_EMAIL, pem = env.FIREBASE_PRIVATE_KEY;
  if (!email || !env.FIREBASE_PROJECT_ID || !pem) throw new Error('firebase_not_configured');
  const now = Math.floor(Date.now() / 1000);
  const uid = 'phone_' + phoneHash.slice(0, 48);
  const enc = value => btoa(JSON.stringify(value)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
const unsigned = enc({alg:'RS256',typ:'JWT'}) + '.' + enc({iss:email,sub:email,aud:'https://identitytoolkit.googleapis.com/google.identitytoolkit.v1.IdentityToolkit',iat:now,exp:now+3600,uid,phone_verified:true,phone_e164:phone});
  const raw = pem.replace(/\\n/g, '\n').replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g, '');
  const keyData = Uint8Array.from(atob(raw), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8',keyData,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,new TextEncoder().encode(unsigned)));
  return unsigned + '.' + btoa(String.fromCharCode(...sig)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
}
async function readBodyLimited(request, maxBytes) {
  const declaredLength = request.headers.get("content-length");
  if (declaredLength !== null) {
    if (!/^\d+$/.test(declaredLength)) throw new Error("invalid_content_length");
    if (Number(declaredLength) > maxBytes) throw new RangeError("request_too_large");
  }
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel("request_too_large").catch(() => {});
        throw new RangeError("request_too_large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

function allowedOrigin(request, env) {
  const origin = request.headers.get("Origin") || "";
  return origin === env.APP_ORIGIN ? origin : "null";
}

export default {
  async fetch(request, env) {
    const origin = allowedOrigin(request, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: {
      "access-control-allow-origin": origin, "access-control-allow-methods": "POST, OPTIONS",
      ...securityHeaders,
      "access-control-allow-headers": "content-type", "vary": "Origin"
    }});
    if (origin === "null") return json({ error: "origin_not_allowed" }, 403, "null");
    if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405, origin);
    if (!env.DB || !env.SMS_GATEWAY_API_KEY || !env.OTP_HMAC_SECRET || env.OTP_HMAC_SECRET.length < 32 || !env.APP_ORIGIN) {
      return json({ error: "server_not_configured" }, 503, origin);
    }

    const contentType = request.headers.get("content-type") || "";
    if (!/^application\/json(?:\s*;\s*[^;=\s]+\s*=\s*(?:"[^"]*"|[^;\s]+))*\s*$/i.test(contentType)) return json({ error: "invalid_request" }, 400, origin);
    // Enforce the byte limit while streaming, including requests without Content-Length.
    let rawBody;
    try {
      rawBody = await readBodyLimited(request, 2048);
    } catch (error) {
      if (error instanceof RangeError) return json({ error: "request_too_large" }, 413, origin);
      return json({ error: "invalid_json" }, 400, origin);
    }
    let body;
    try { body = JSON.parse(rawBody); } catch { return json({ error: "invalid_json" }, 400, origin); }
    if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "invalid_request" }, 400, origin);
    const path = new URL(request.url).pathname;
    const phone = normalizePakistanPhone(body.phone);
    if (!phone) return json({ error: "invalid_pakistan_number", message: "پاکستانی موبائل نمبر درست درج کریں۔" }, 400, origin);

    const now = Date.now();
    const phoneHash = await hmac(env.OTP_HMAC_SECRET, "phone:" + phone);
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    const ipHash = await hmac(env.OTP_HMAC_SECRET, "ip:" + ip);

    if (path === "/otp/request") {
      const recent = await env.DB.prepare("SELECT created_at FROM otp_request_log WHERE phone_hash = ? ORDER BY created_at DESC LIMIT 1").bind(phoneHash).first();
      if (recent && now - recent.created_at < 30000) return json({ error: "wait_before_resend", retryAfter: Math.ceil((30000 - (now - recent.created_at))/1000) }, 429, origin);
      const phoneCount = await env.DB.prepare("SELECT COUNT(*) AS n FROM otp_request_log WHERE phone_hash = ? AND created_at > ?").bind(phoneHash, now - 86400000).first();
      const ipCount = await env.DB.prepare("SELECT COUNT(*) AS n FROM otp_request_log WHERE ip_hash = ? AND created_at > ?").bind(ipHash, now - 3600000).first();
      if ((phoneCount?.n || 0) >= 5 || (ipCount?.n || 0) >= 20) return json({ error: "rate_limited" }, 429, origin);

      const otp = randomOtp();
      const codeHash = await hmac(env.OTP_HMAC_SECRET, phoneHash + ":" + otp);
      const id = crypto.randomUUID();
      await env.DB.prepare("DELETE FROM otp_codes WHERE expires_at < ?").bind(now).run();
      await env.DB.prepare("DELETE FROM verified_phones WHERE expires_at < ? OR (consumed = 1 AND created_at < ?)").bind(now, now - 86400000).run();
      await env.DB.prepare("DELETE FROM otp_request_log WHERE created_at < ?").bind(now - 86400000).run();
      // Re-check cooldown and quotas inside the INSERT so simultaneous requests cannot
      // all pass the earlier advisory SELECT checks.
      const logged = await env.DB.prepare(`
        INSERT INTO otp_request_log (id, phone_hash, ip_hash, created_at)
        SELECT ?, ?, ?, ?
        WHERE NOT EXISTS (
          SELECT 1 FROM otp_request_log WHERE phone_hash = ? AND created_at > ?
        )
        AND (SELECT COUNT(*) FROM otp_request_log WHERE phone_hash = ? AND created_at > ?) < 5
        AND (SELECT COUNT(*) FROM otp_request_log WHERE ip_hash = ? AND created_at > ?) < 20
      `).bind(id, phoneHash, ipHash, now, phoneHash, now - 30000, phoneHash, now - 86400000, ipHash, now - 3600000).run();
      if (!logged.meta || logged.meta.changes !== 1) {
        return json({ error: "rate_limited" }, 429, origin);
      }
      await env.DB.prepare("DELETE FROM otp_codes WHERE phone_hash = ?").bind(phoneHash).run();
      await env.DB.prepare("INSERT INTO otp_codes (id, phone_hash, ip_hash, code_hash, created_at, expires_at, attempts, used) VALUES (?, ?, ?, ?, ?, ?, 0, 0)")
        .bind(id, phoneHash, ipHash, codeHash, now, now + 120000).run();

      let sms;
      try {
        sms = await fetch("https://app.sms-gateway.app/api/v1/messages", {
          method: "POST",
          headers: { "authorization": "Bearer " + env.SMS_GATEWAY_API_KEY, "content-type": "application/json", "idempotency-key": id },
          body: JSON.stringify({ to: [phone], text: "Your RoGo verification code is " + otp + ". It expires in 2 minutes.", type: "sms" })
        });
      } catch {
        await env.DB.prepare("DELETE FROM otp_codes WHERE id = ?").bind(id).run();
        return json({ error: "sms_provider_unavailable" }, 502, origin);
      }
      if (!sms.ok && sms.status !== 202) {
        await env.DB.prepare("DELETE FROM otp_codes WHERE id = ?").bind(id).run();
        return json({ error: "sms_provider_rejected", providerStatus: sms.status }, 502, origin);
      }
      return json({ ok: true, expiresIn: 120, resendAfter: 30, delivery: "queued" }, 202, origin);
    }

    if (path === '/otp/consume') {
      const proof = String(body.proof || '');
      if (!/^[a-f0-9]{64}$/.test(proof)) return json({ error: 'invalid_proof' }, 400, origin);
      const proofHash = await hmac(env.OTP_HMAC_SECRET, 'proof:' + proof);
      const record = await env.DB.prepare('SELECT phone_hash FROM verified_phones WHERE proof_hash = ? AND consumed = 0 AND expires_at >= ?').bind(proofHash, now).first();
      if (!record || record.phone_hash !== phoneHash) return json({ error: 'proof_invalid_or_expired' }, 400, origin);
      if (!env.FIREBASE_CLIENT_EMAIL || !env.FIREBASE_PRIVATE_KEY || !env.FIREBASE_PROJECT_ID) return json({ error: 'firebase_not_configured' }, 503, origin);
      // Mint first so a temporary signing/configuration failure does not burn a valid proof.
      let token;
      try {
        token = await firebaseCustomToken(env, phone, record.phone_hash);
      } catch {
        return json({ error: 'firebase_token_unavailable' }, 503, origin);
      }
      // Atomically consume the proof only after token creation succeeds.
      const claimed = await env.DB.prepare('UPDATE verified_phones SET consumed = 1 WHERE proof_hash = ? AND consumed = 0 AND expires_at >= ?').bind(proofHash, now).run();
      if (!claimed.meta || claimed.meta.changes !== 1) return json({ error: 'proof_invalid_or_expired' }, 400, origin);
      return json({ ok: true, customToken: token, phone }, 200, origin);
    }
    if (path === "/otp/verify") {
      const code = String(body.code || "").trim();
      if (!/^\d{6}$/.test(code)) return json({ error: "invalid_code" }, 400, origin);
      const row = await env.DB.prepare("SELECT id, code_hash, expires_at, attempts, used FROM otp_codes WHERE phone_hash = ? ORDER BY created_at DESC LIMIT 1").bind(phoneHash).first();
      if (!row || row.used || row.expires_at < now || row.attempts >= 5) return json({ error: "invalid_or_expired_code" }, 400, origin);
      const submittedHash = await hmac(env.OTP_HMAC_SECRET, phoneHash + ":" + code);
      if (!constantTimeEqual(submittedHash, row.code_hash)) {
        await env.DB.prepare("UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ? AND used = 0 AND attempts < 5 AND expires_at >= ?").bind(row.id, now).run();
        return json({ error: "invalid_or_expired_code" }, 400, origin);
      }
      const claimed = await env.DB.prepare("UPDATE otp_codes SET used = 1 WHERE id = ? AND used = 0 AND attempts < 5 AND expires_at >= ?").bind(row.id, now).run();
      if (!claimed.meta || claimed.meta.changes !== 1) return json({ error: "invalid_or_expired_code" }, 400, origin);
      const proofPayload = phoneHash + ":" + now + ":" + crypto.randomUUID();
      const proof = await hmac(env.OTP_HMAC_SECRET, "verified:" + proofPayload);
      await env.DB.prepare("INSERT INTO verified_phones (proof_hash, phone_hash, created_at, expires_at, consumed) VALUES (?, ?, ?, ?, 0)")
        .bind(await hmac(env.OTP_HMAC_SECRET, "proof:" + proof), phoneHash, now, now + 600000).run();
      return json({ ok: true, verified: true, phone, proof, proofExpiresIn: 600 }, 200, origin);
    }
    return json({ error: "not_found" }, 404, origin);
  }
};
