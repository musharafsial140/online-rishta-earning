import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('public/callchat.html', 'utf8');
const onboarding = readFileSync('public/callchat-onboarding.js', 'utf8');
const firebase = JSON.parse(readFileSync('firebase.json', 'utf8'));

assert.match(onboarding, /document\.addEventListener\('click'/);
assert.match(onboarding, /closest\('#callGetStartedButton'\)/);
assert.match(onboarding, /\}, true\)/);
assert.match(onboarding, /showOnly\(choices\)/);
assert.match(onboarding, /showOnly\(emailForm\)/);
assert.match(onboarding, /showOnly\(phoneForm\)/);
assert.match(html, /id="callGetStartedButton"/);
assert.match(html, /id="callAuthChoices" hidden/);
assert.match(html, /id="emailSignup" hidden/);
assert.match(html, /id="phoneSignup" hidden/);
assert.match(html, /id="callProfileStep" hidden/);
assert.match(html, /id="allowOtpAutofill"/);
assert.match(html, /id="denyOtpAutofill"/);
assert.match(html, /navigator\.credentials\.get/);
assert.match(html, /signInWithPhoneNumber\(auth,fullPhone,phoneVerifier\)/);
assert.match(html, /await phoneConfirmation\.confirm\(otp\)/);
assert.match(html, /user\.emailVerified\|\|user\.phoneNumber/);
assert.equal(firebase.functions?.source, 'functions');

console.log('RoGo Call & Chat step-by-step onboarding tests passed.');
