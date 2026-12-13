import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const handlers = {};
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
  addEventListener(type, handler, capture) { handlers[type] = { handler, capture }; },
  querySelector(selector) { return selector === 'main.wrap' ? main : null; },
  getElementById(id) { return ids[id] || null; }
};

vm.runInNewContext(readFileSync('public/callchat-onboarding.js', 'utf8'), { document });
assert.equal(typeof handlers.click?.handler, 'function', 'document click handler is installed');
assert.equal(handlers.click.capture, true, 'handler captures mobile taps before other handlers');

let prevented = false;
let stopped = false;
handlers.click.handler({
  target: { closest: selector => selector === '#callGetStartedButton' ? ids.callGetStartedButton : null },
  preventDefault() { prevented = true; },
  stopImmediatePropagation() { stopped = true; }
});

assert.equal(prevented, true);
assert.equal(stopped, true);
assert.equal(ids.callGetStarted.hidden, true, 'welcome screen closes');
assert.equal(ids.callAuthChoices.hidden, false, 'authentication choices open');
assert.equal(ids.emailSignup.hidden, true, 'email form remains closed initially');
assert.equal(ids.phoneSignup.hidden, true, 'phone form remains closed initially');
assert.equal(extra.hidden, true, 'other app sections remain locked');
assert.equal(ids.toggleAuthMethod.textContent, 'Gmail سے اکاؤنٹ بنائیں');
assert.equal(ids.callAuthChoices.scrolled, true, 'choices are brought into view');
console.log('PASS: Call & Chat Get Started tap opens authentication choices.');
