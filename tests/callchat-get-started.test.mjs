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
assert.equal((html.match(/createUserWithEmailAndPassword\\(auth,credentials\\.email,credentials\\.password\\)/g)||[]).length, 1, 'one registration click has exactly one Firebase account-creation handler');
assert.doesNotMatch(html, /document\\.getElementById\\('callEmailCreate'\\)\\.addEventListener/, 'legacy duplicate registration handler is absent');
assert.match(html, /error\\?\\.code\\|\\|'', 'Firebase errors are mapped without displaying undefined');
assert.match(html, /sendEmailVerification\(result\.user/, 'new account sends verification email');
assert.match(html, /signInWithEmailAndPassword\(auth,credentials\.email,credentials\.password\)/, 'login button authenticates with Firebase');
assert.match(html, /reload\(auth\.currentUser\)/, 'verification button refreshes Firebase email status');
assert.match(html, /email-already-in-use/, 'existing accounts get a useful error');
assert.match(html, /operation-not-allowed/, 'disabled Firebase Email/Password provider is explained');
assert.match(html, /phoneE164:phone/, 'mobile number is stored as unverified contact data after email verification');
assert.match(html, /id="phoneSignup" hidden/, 'phone-number signup screen is hidden from the registration flow');
assert.doesNotMatch(html, /id="toggleAuthMethod"/, 'no switch to phone-number signup is shown');
assert.match(html, /id="callContactPhone"/, 'contact number is requested only in the post-verification profile form');
assert.match(html, /id="togglePasswordVisibility"/, 'password visibility eye control exists');
assert.match(html, /id="installStandaloneApp"/, 'standalone app install action exists');
assert.ok(html.indexOf('id="installStandaloneApp"') < html.indexOf('id="callEmailCreate"'), 'install action is placed beside the account registration controls');
assert.match(html, /rogo-install-action/, 'install action stays visible with the email signup form');
assert.doesNotMatch(html, /اسی بٹن سے موبائل نمبر پر تبدیل کریں|موبائل SIM سے اکاؤنٹ بنائیں/, 'phone SIM registration option is removed from the user-facing page');
assert.match(html, /button\.textContent=visible\?'🙈 چھپائیں':'👁️ دکھائیں'/, 'password eye toggles visible and hidden states');

console.log('Call & Chat Gmail signup and verification tests passed.');
