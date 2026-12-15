import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('public/callchat.html', 'utf8');
const onboarding = readFileSync('public/callchat-onboarding.js', 'utf8');
const firebase = JSON.parse(readFileSync('firebase.json', 'utf8'));

assert.match(onboarding, /document\.addEventListener\('click'/, 'Get Started uses delegated click handling');
assert.match(onboarding, /closest\('#callGetStartedButton'\)/, 'Get Started button is found through event delegation');
assert.match(onboarding, /\}, true\)/, 'Get Started listener runs in capture phase');
assert.match(onboarding, /emailForm\.hidden = false/, 'Get Started opens Gmail signup directly');
assert.match(onboarding, /phoneForm\.hidden = true/, 'phone OTP signup remains hidden');
assert.match(onboarding, /hide\(choices\)/, 'extra account-method chooser is skipped');
assert.match(onboarding, /window\.__rogoCallStarted = true/, 'Get Started state is exposed to profile readiness flow');
assert.match(html, /id="callGetStartedButton"/, 'welcome screen has a Get Started control');
assert.match(html, /id="emailSignup" hidden/, 'Gmail signup starts hidden until Get Started');
assert.match(html, /id="phoneSignup" hidden/, 'legacy phone OTP signup is not exposed');
assert.match(html, /id="callSendEmailLink"/, 'free email-link send control exists');
assert.match(html, /id="callEmailLinkStatus"/, 'email-link status is visible');
assert.doesNotMatch(html, /id="callSendEmailOtp"|id="callVerifyEmailOtp"|id="callEmailOtp"/, 'new signup has no OTP controls');
assert.match(html, /sendSignInLinkToEmail\(auth,email,emailLinkSettings\(\)\)/, 'Firebase sends passwordless sign-in link');
assert.match(html, /handleCodeInApp:true/, 'email link completes in the app');
assert.match(html, /isSignInWithEmailLink\(auth,window\.location\.href\)/, 'email-link callback is detected');
assert.match(html, /signInWithEmailLink\(auth,email\.trim\(\)\.toLowerCase\(\),window\.location\.href\)/, 'email-link callback signs in user');
assert.match(html, /credential\.user\.emailVerified/, 'verified email is checked before profile step');
assert.match(html, /signInWithEmailAndPassword\(auth,credentials\.email,credentials\.password\)/, 'legacy login remains email/password');
assert.ok(html.includes("sendEmailVerification(auth.currentUser"), 'legacy account verification recovery remains available');
assert.doesNotMatch(html, /createUserWithEmailAndPassword\(auth,credentials\.email,credentials\.password\)/, 'new signup does not require a password');
assert.equal(firebase.functions?.source, 'functions', 'existing Functions config remains unchanged; not needed by the new client');

console.log('Call & Chat Get Started and free Gmail link tests passed.');
