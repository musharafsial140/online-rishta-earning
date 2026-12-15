import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('public/callchat.html', 'utf8');
const onboarding = readFileSync('public/callchat-onboarding.js', 'utf8');
const firebase = JSON.parse(readFileSync('firebase.json', 'utf8'));

assert.match(onboarding, /document\.addEventListener\('click'/, 'Get Started uses delegated click handling');
assert.match(onboarding, /closest\('#callGetStartedButton'\)/, 'Get Started button is found through event delegation');
assert.match(onboarding, /\}, true\)/, 'Get Started listener runs in capture phase');
assert.match(onboarding, /emailForm\.hidden = true/, 'Gmail signup stays hidden');
assert.match(onboarding, /phoneForm\.hidden = false/, 'Get Started opens phone OTP signup directly');
assert.match(onboarding, /hide\(choices\)/, 'extra account-method chooser is skipped');
assert.match(onboarding, /window\.__rogoCallStarted = true/, 'Get Started state is exposed to profile readiness flow');
assert.match(html, /id="callGetStartedButton"/, 'welcome screen has a Get Started control');
assert.match(html, /id="emailSignup" hidden/, 'Gmail signup is hidden');
assert.match(html, /id="phoneSignup" hidden/, 'phone signup waits until Get Started');
assert.match(html, /id="phoneNumber"/, 'single phone number field exists');
assert.match(html, /id="phoneOtpBoxes"/, 'six-digit SMS OTP entry exists');
assert.match(html, /signInWithPhoneNumber\(auth,fullPhone,phoneVerifier\)/, 'Firebase sends SMS OTP');
assert.match(html, /new RecaptchaVerifier\(auth,'recaptcha-container'/, 'phone auth uses Firebase reCAPTCHA');
assert.match(html, /phoneResendUntil=Date\.now\(\)\+30000/, 'resend cooldown is 30 seconds');
assert.match(html, /phoneOtpExpiresAt=Date\.now\(\)\+120000/, 'OTP expires after two minutes');
assert.match(html, /user\.phoneNumber/, 'profile requires verified phone auth');
assert.doesNotMatch(html, /id="callContactPhone"/, 'profile does not ask for phone number twice');
assert.doesNotMatch(html, /createUserWithEmailAndPassword\(auth,credentials\.email,credentials\.password\)/, 'new signup does not require a password');
assert.equal(firebase.functions?.source, 'functions', 'existing Functions config remains unchanged; not needed by the new client');

console.log('Call & Chat Get Started and free Gmail link tests passed.');
