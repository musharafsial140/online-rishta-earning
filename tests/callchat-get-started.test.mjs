import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync('public/callchat.html','utf8');
const onboarding=readFileSync('public/callchat-onboarding.js','utf8');
const firebase=JSON.parse(readFileSync('firebase.json','utf8'));
assert.match(onboarding,/document\.addEventListener\('click'/);
assert.match(onboarding,/closest\('#callGetStartedButton'\)/);
assert.match(onboarding,/\},\s*true\)/);
assert.match(onboarding,/window\.__rogoCallAuthIntent='create';window\.__rogoCallAuthChosen=false;try\{await clearPreviousAccount\(\);render\('phone'\)/);
assert.match(onboarding,/render\('gmail'\)/);
assert.match(onboarding,/render\('phone'\)/);
assert.match(html,/id="callGetStartedButton"/);
assert.match(html,/id="callAuthChoices" hidden/);
assert.match(html,/id="emailSignup" hidden/);
assert.match(html,/id="phoneSignup" hidden/);
for(const id of ['callProfileNameStep','callProfileAboutStep','callProfileReviewStep'])assert.match(html,new RegExp('id="'+id+'" hidden'));
assert.match(html,/id="allowOtpAutofill"/);
assert.match(html,/id="denyOtpAutofill"/);
assert.match(html,/navigator\.credentials\.get/);
assert.match(html,/signInWithPhoneNumber\(auth,fullPhone,phoneVerifier\)/);
assert.match(html,/await phoneConfirmation\.confirm\(otp\)/);
// Returning users must stay signed in across reloads and reopen their saved profile.
assert.match(html,/await setPersistence\(auth,browserLocalPersistence\)/);
assert.match(html,/inMemoryPersistence/);
assert.match(html,/catch\(persistenceError\)/);
assert.match(html,/onAuthStateChanged\(auth,async u=>/);
assert.match(html,/if\(profile\.exists\(\)\)\{/);
assert.match(html,/window\.__rogoCallProfileReady=true/);
assert.match(html,/user\.emailVerified\|\|user\.phoneNumber/);
assert.equal(firebase.functions?.source,'functions');

// Keep the requested small brand footer and do not expose a phone-like contact number.
assert.ok(html.includes('<footer class="rogo-brand-footer" aria-label="RoGo Call and Chat credit"><small>Made in Pakistan 🇵🇰 | Created by Musharaf Sial | Burewala, Pakistan | RoGo Call &amp; Chat</small></footer>'));
assert.doesNotMatch(html,/0341xxx4240|Pvt\\. Ltd\\./);

// Call & Chat privacy controls are independent, persistent, and visibly syncBlur the page on focus loss.
for(const id of ['rogoScreenSecurity','rogoScreenshotProtection','rogoRecordingProtection','rogoScreenSecurityStatus']) {
  assert.ok(html.includes('id="'+id+'"'), 'screen security control exists: '+id);
}
assert.match(html,/rogoCallScreenSecurityV1/,'screen privacy preferences persist on this device');
assert.match(html,/rogo-screen-blurred/,'privacy settings activate the blur state');
assert.match(html,/body\.rogo-callchat-page\.rogo-screen-blurred::after/,'privacy state displays a full-screen shield');
assert.match(html,/visibilitychange/,'privacy shield responds to app backgrounding');
assert.match(html,/window\.addEventListener\('blur'/,'privacy shield responds to window focus loss');
assert.match(html,/یہ براؤزر کی سطح کی پرائیویسی ہے، اسکرین شاٹ یا بیرونی ریکارڈنگ بلاک نہیں کرتی/,'browser limitations are disclosed honestly');
assert.doesNotMatch(html,/rogo-help-fab|help\.html\?from=callchat/,'Call & Chat no longer shows the floating help shortcut');
assert.doesNotMatch(html,/rogoPrayerTimes|clock-widget\.js|نماز کے اوقات|لوکیشن سروس|navigator\.geolocation/,'prayer-time and geolocation widgets are absent from Call & Chat');

console.log('RoGo Call & Chat three-stage onboarding tests passed.');

assert.match(html,/id="backToCallAuthChoicesEmail"/);
assert.match(html,/id="backToCallAuthChoicesPhone"/);
assert.match(html,/id="backToCallAuthChoicesProfile"/);
assert.match(onboarding,/addEventListener\('popstate'/);
assert.match(onboarding,/history\.pushState/);
assert.match(onboarding,/window\.rogoCallSignOut/);
assert.match(onboarding,/render\('choices',false\)/);
assert.match(onboarding,/render\('profile-name'\)/);
assert.match(html,/window\.__rogoCallAuthChosen=false/);
assert.match(html,/if\(!window\.__rogoCallAuthChosen&&!profile\.exists\(\)\)/);
assert.match(html,/id="callGmailInstructions"/);
assert.match((readFileSync('public/language.js','utf8')),/currentUrl\.searchParams\.set\('lang',lang\)/);
assert.equal((html.match(/<script src="language\.js" defer><\/script>/g)||[]).length,1);


const helpHtml=readFileSync('public/help.html','utf8');
// Screen privacy controls are independently switchable and explicitly disclose browser limits.
assert.match(html,/id="rogoScreenSecurity"/);
assert.match(html,/id="rogoScreenshotProtection" type="checkbox" checked/);
assert.match(html,/id="rogoRecordingProtection" type="checkbox" checked/);
assert.match(html,/localStorage\.setItem\(key,JSON\.stringify\(preferences\)\)/);
assert.match(html,/window\.addEventListener\('blur',syncBlur\)/);
assert.match(html,/document\.addEventListener\('visibilitychange'/);
assert.match(html,/rogo-screen-security-change/);
assert.match(html,/FLAG_SECURE/);
assert.doesNotMatch(html,/class="[^"]*(?:rogo-time-card|rogo-prayer-area|rogo-location)/);
assert.doesNotMatch(html,/نماز کے اوقات|Prayer times|روگو-پرائر/i);
// The police-specific help workflow and hotline are removed from the help centre.
assert.doesNotMatch(helpHtml,/پولیس|police|tel:15|#police/i);
assert.match(helpHtml,/tel:1122/);
console.log('RoGo Call & Chat back navigation and explicit account-choice tests passed.');

// Guard the finished onboarding/profile page against duplicate DOM IDs and duplicate credit footers.
const ids = [...html.matchAll(/\\bid=["']([^"']+)["']/g)].map(match => match[1]);
assert.equal(new Set(ids).size, ids.length, 'Call & Chat page must not contain duplicate element IDs');
assert.equal((html.match(/class="rogo-brand-footer"/g) || []).length, 1, 'Call & Chat must render exactly one brand footer');
assert.match(html, /Date\\.now\\(\\)\\+30000/, 'OTP resend cooldown remains 30 seconds');
assert.match(html, /Date\\.now\\(\\)\\+120000/, 'OTP expiry remains two minutes');
assert.match(html, /replace\\(\\/^0\\+\\/, ''\\)/, 'Pakistan local numbers normalize a leading zero for E.164 without rewriting the visible input');
