import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('public/callchat.html', 'utf8');
const onboarding = readFileSync('public/callchat-onboarding.js', 'utf8');
const firebase = JSON.parse(readFileSync('firebase.json', 'utf8'));

assert.match(onboarding, /document\.addEventListener\('click'/, 'Get Started uses delegated click handling');
assert.match(onboarding, /closest\('#callGetStartedButton'\)/, 'Get Started button is found through event delegation');
assert.match(onboarding, /\}, true\)/, 'Get Started listener runs in capture phase');
assert.match(onboarding, /hide\(emailForm\)/, 'Gmail signup stays hidden before Get Started');
assert.match(onboarding, /hide\(phoneForm\)/, 'phone OTP signup stays hidden');
assert.match(onboarding, /emailForm\.hidden = false/, 'Get Started opens Gmail signup');
assert.match(onboarding, /phoneForm\.hidden = true/, 'Get Started keeps phone OTP hidden');
assert.match(onboarding, /window\.__rogoCallStarted = true/, 'Get Started state is exposed to profile readiness flow');
assert.match(html, /id="callGetStartedButton"/, 'welcome screen has a Get Started control');
assert.match(html, /id="emailSignup" hidden/, 'Gmail signup starts hidden');
assert.match(html, /id="phoneSignup" hidden/, 'phone signup remains hidden');
assert.match(html, /sendSignInLinkToEmail\(auth,email,emailLinkSettings\(\)\)/, 'new account uses Firebase passwordless email link');
assert.match(html, /isSignInWithEmailLink\(auth,window\.location\.href\)/, 'email link callback is recognized');
assert.match(html, /signInWithEmailLink\(auth,email\.trim\(\)\.toLowerCase\(\),window\.location\.href\)/, 'email link completes sign-in');
assert.match(html, /auth\/operation-not-allowed/, 'disabled Firebase email-link provider has a clear error');
assert.match(html, /user\.emailVerified/, 'profile requires verified Gmail');
assert.doesNotMatch(html, /createUserWithEmailAndPassword\(auth,credentials\.email,credentials\.password\)/, 'new signup does not require a password');
assert.equal(firebase.functions?.source, 'functions', 'existing Functions config remains unchanged');

console.log('Call & Chat Gmail-first Get Started and passwordless link tests passed.');
