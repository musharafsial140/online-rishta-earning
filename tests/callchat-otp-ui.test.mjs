import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync("public/callchat.html", "utf8");

test("Call & Chat uses one Pakistani phone input and E.164 normalization", () => {
  assert.match(page, /id="phone"/);
  assert.match(page, /function normalizePkPhone/);
  assert.match(page, /\^03\[0-9\]\{9\}\$/);
  assert.match(page, /\+92/);
  assert.equal((page.match(/id="phone"/g) || []).length, 1);
});

test("OTP UI enforces six digits, two-minute expiry, and 30-second resend", () => {
  assert.match(page, /\^\[0-9\]\{6\}\$/);
  assert.match(page, /startOtpTimer\(120\)/);
  assert.match(page, /cooldown=30/);
  assert.match(page, /کوڈ کی میعاد ختم ہو گئی/);
  assert.match(page, /signInWithCustomToken\(auth,cd\.customToken\)/);
});

test("chat moderation controls and realtime messaging remain present", () => {
  for (const id of ["start", "send", "block", "unblock", "report"]) {
    assert.match(page, new RegExp('id="' + id + '"'));
  }
  assert.match(page, /onSnapshot\(/);
  assert.match(page, /chatRooms/);
});
