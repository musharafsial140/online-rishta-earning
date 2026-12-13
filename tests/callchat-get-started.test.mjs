import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const handlers = [];
const makeElement = (id) => ({
  id, hidden: false, textContent: '', dataset: {},
  scrollIntoView() { this.scrolled = true; }
});
const ids = Object.fromEntries([
  'callGetStartedButton', 'callGetStarted', 'callAuthChoices',
  'emailSignup', 'phoneSignup', 'toggleAuthMethod',
  'authMethodHint', 'callGetStartedStatus'
].map(id => [id, makeElement(id)]));
const extra = makeElement('otherAppSection');
const main = { children: [ids.callGetStarted, ids.callAuthChoices, ids.emailSignup, extra, ids.phoneSignup] };
const document = {
  readyState: 'complete',
  documentElement: { dataset: {} },
  addEventListener(type, handler, capture) { if (type === 'click') handlers.push({ handler, capture }); },
  querySelector(selector) { return selector === 'main.wrap' ? main : null; },
  getElementById(id) { return ids[id] || null; }
};

vm.runInNewContext(readFileSync('public/callchat-onboarding.js', 'utf8'), { document, window: {} });
assert.equal(handlers.length, 2, 'welcome and method-switch capture handlers are installed');
assert.ok(handlers.every(item => item.capture === true), 'handlers capture taps before other page handlers');

function tap(id) {
  let prevented = false, stopped = false;
  const event = {
    target: { closest: selector => selector === '#' + id ? ids[id] : null },
    preventDefault() { prevented = true; },
    stopImmediatePropagation() { stopped = true; }
  };
  handlers.forEach(item => item.handler(event));
  assert.equal(prevented, true, id + ' tap is handled');
  assert.equal(stopped, true, id + ' tap prevents competing handlers');
}

tap('callGetStartedButton');
assert.equal(ids.callGetStarted.hidden, true, 'welcome screen closes');
assert.equal(ids.callAuthChoices.hidden, false, 'authentication switch opens');
assert.equal(ids.emailSignup.hidden, false, 'email form opens by default');
assert.equal(ids.phoneSignup.hidden, true, 'phone form starts closed');
assert.equal(extra.hidden, true, 'other app sections remain locked');
assert.equal(ids.toggleAuthMethod.textContent, 'موبائل نمبر سے اکاؤنٹ بنائیں');
assert.equal(ids.callAuthChoices.scrolled, true, 'authentication switch is brought into view');

tap('toggleAuthMethod');
assert.equal(ids.emailSignup.hidden, true, 'first switch closes email form');
assert.equal(ids.phoneSignup.hidden, false, 'first switch opens phone form');
assert.equal(ids.toggleAuthMethod.textContent, 'ای میل سے اکاؤنٹ بنائیں');

tap('toggleAuthMethod');
assert.equal(ids.emailSignup.hidden, false, 'second switch reopens email form');
assert.equal(ids.phoneSignup.hidden, true, 'second switch closes phone form');
assert.equal(ids.toggleAuthMethod.textContent, 'موبائل نمبر سے اکاؤنٹ بنائیں');
console.log('PASS: Call & Chat starts on Gmail and one shared button switches to phone and back.');
