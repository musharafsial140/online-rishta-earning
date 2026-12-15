import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('public/callchat.html', 'utf8');
const onboarding = readFileSync('public/callchat-onboarding.js', 'utf8');
const backend = readFileSync('functions/index.js', 'utf8');
const firebase = JSON.parse(readFileSync('firebase.json', 'utf8'));

assert.match(onboarding, /closest\('#callGetStartedButton'\)/, 'Get Started is handled');
assert.match(onboarding, /emailForm\.hidden = false/, 'Get Started opens Gmail signup');
assert.match(onboarding, /phoneForm\) phoneForm\.hidden = true/, 'phone signup remains hidden');
assert.match(html, /id="callSendEmailOtp"/, 'send OTP control exists');
assert.match(html, /id="callVerifyEmailOtp"/, 'verify OTP control exists');
assert.match(html, /id="callEmailOtp"/, 'six-digit OTP field exists');
assert.match(html, /getFunctions\(app,'asia-south1'\)/, 'Functions client uses asia-south1');
assert.match(html, /httpsCallable\(functions,'sendCallEmailOtp'\)/, 'send action calls backend');
assert.match(html, /httpsCallable\(functions,'verifyCallEmailOtp'\)/, 'verify action calls backend');
assert.match(html, /signInWithCustomToken\(auth,result\.data\.customToken\)/, 'verified signup uses custom token');
assert.match(html, /if\(!\/\^\\d\{6\}\$\//, 'frontend validates six OTP digits');
assert.match(html, /signInWithEmailAndPassword\(auth,credentials\.email,credentials\.password\)/, 'legacy login remains email/password');
assert.equal(html.includes("sendEmailVerification(result.user"), false, 'new signup uses OTP instead of a verification link');
assert.ok(html.includes("sendEmailVerification(auth.currentUser"), 'legacy account verification recovery remains available');
assert.doesNotMatch(html, /createUserWithEmailAndPassword\(auth,credentials\.email,credentials\.password\)/, 'new signup does not require a password');
assert.match(backend, /exports\.sendCallEmailOtp/, 'send callable function exists');
assert.match(backend, /exports\.verifyCallEmailOtp/, 'verify callable function exists');
assert.match(backend, /randomInt\(0, 1000000\)/, 'OTP is cryptographically generated');
assert.match(backend, /now \+ 2 \* 60 \* 1000/, 'OTP expires in two minutes');
assert.match(backend, /https:\/\/api\.resend\.com\/emails/, 'Resend API is called server-side');
assert.equal(firebase.functions.source, 'functions', 'Firebase Functions source is configured');
assert.equal(firebase.functions.runtime, 'nodejs22', 'Node.js 22 is configured');

console.log('Call & Chat Get Started and email OTP tests passed.');
