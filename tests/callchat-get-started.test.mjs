import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('public/callchat.html', 'utf8');
const onboarding = readFileSync('public/callchat-onboarding.js', 'utf8');

assert.match(onboarding, /closest\('#callGetStartedButton'\)/, 'Get Started is handled');
assert.match(onboarding, /emailForm\.hidden = false/, 'Get Started opens email signup');
assert.match(onboarding, /phoneForm\) phoneForm\.hidden = true/, 'phone OTP signup remains disabled');
assert.match(html, /id="callEmailCreate"/, 'create-account button exists');
assert.match(html, /id="callEmailLogin"/, 'login button exists');
assert.match(html, /id="callEmailVerified"/, 'email verification confirmation button exists');
assert.match(html, /createUserWithEmailAndPassword\(auth,credentials\.email,credentials\.password\)/, 'create button creates Firebase email account');
assert.match(html, /sendEmailVerification\(result\.user/, 'new account sends verification email');
assert.match(html, /signInWithEmailAndPassword\(auth,credentials\.email,credentials\.password\)/, 'login button authenticates with Firebase');
assert.match(html, /reload\(auth\.currentUser\)/, 'verification button refreshes Firebase email status');
assert.match(html, /email-already-in-use/, 'existing accounts get a useful error');
assert.match(html, /operation-not-allowed/, 'disabled Firebase Email/Password provider is explained');
assert.match(html, /phoneE164:phone/, 'mobile number is stored as unverified contact data after email verification');
assert.doesNotMatch(html, /signInWithPhoneNumber\(auth,/, 'phone OTP flow is not used for signup');

console.log('Call & Chat Gmail signup and verification tests passed.');
