import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const handlers = [];
const makeElement = (id) => ({ id, hidden: false, textContent: '', dataset: {}, scrollIntoView() {}, focus() { this.focused = true; } });
const ids = Object.fromEntries(['callGetStartedButton','callGetStarted','callAuthChoices','emailSignup','phoneSignup','callGetStartedStatus','phoneNumber'].map(id => [id, makeElement(id)]));
const extra = makeElement('otherAppSection');
const main = { children: [ids.callGetStarted,ids.callAuthChoices,ids.emailSignup,extra,ids.phoneSignup] };
const document = {
 readyState:'complete', documentElement:{dataset:{}},
 addEventListener(type,handler,capture){if(type==='click')handlers.push({handler,capture});},
 querySelector(selector){return selector==='main.wrap'?main:null;},
 getElementById(id){return ids[id]||null;}
};
vm.runInNewContext(readFileSync('public/callchat-onboarding.js','utf8'),{document,window:{}});
assert.equal(handlers.length,1,'only the welcome handler is installed');
assert.equal(handlers[0].capture,true,'welcome tap is captured');
let prevented=false,stopped=false;
handlers[0].handler({target:{closest:s=>s==='#callGetStartedButton'?ids.callGetStartedButton:null},preventDefault(){prevented=true;},stopImmediatePropagation(){stopped=true;}});
assert.equal(prevented,true);
assert.equal(stopped,true);
assert.equal(ids.callGetStarted.hidden,true);
assert.equal(ids.phoneSignup.hidden,false,'phone OTP signup opens directly');
assert.equal(ids.emailSignup.hidden,true,'email signup stays closed');
assert.equal(ids.callAuthChoices.hidden,true,'no method selector is shown');
assert.equal(extra.hidden,true,'other app sections remain locked');
assert.equal(ids.phoneNumber.focused,true,'phone field receives focus');
console.log('Call & Chat phone-only onboarding tests passed.');
