import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const rules = readFileSync("firestore.rules", "utf8");
const worker = readFileSync("workers/callchat-otp/src/index.js", "utf8");
const page = readFileSync("public/callchat.html", "utf8");

test("verified phone claim is minted by OTP backend and required for chat access", () => {
  assert.match(worker, /phone_verified\s*:\s*true/);
  const chatRules = rules.slice(rules.indexOf("match /chatRooms/"), rules.indexOf("match /earningTasks/"));
  assert.match(chatRules, /phoneVerified\(\)/);
  assert.match(chatRules, /allow read: if phoneVerified\(\) && participant\(\) && noBlock\(\)/);
  assert.match(chatRules, /return phoneVerified\(\) && request\.auth\.uid in members/);
});

test("Call & Chat page calls OTP request, verify and consume endpoints", () => {
  for (const endpoint of ["/otp/request", "/otp/verify", "/otp/consume"]) {
    assert.ok(page.includes(endpoint), "missing " + endpoint);
  }
  assert.match(page, /signInWithCustomToken\(auth,cd\.customToken\)/);
  assert.match(page, /function normalizePkPhone/);
  assert.match(page, /startOtpTimer\(120\)/);
});

test("chat creation requires an approved profile and moderation remains available", () => {
  assert.match(page, /p\.data\(\)\.status!=='approved'/);
  for (const id of ["block", "unblock", "report", "send"]) {
    assert.ok(page.includes('id="' + id + '"'), "missing control " + id);
  }
});
