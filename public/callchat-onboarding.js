(() => {
  'use strict';

  function attachGetStartedHandler() {
    if (document.documentElement.dataset.rogoGetStartedGuard === '1') return;
    document.documentElement.dataset.rogoGetStartedGuard = '1';

    // Capture the welcome tap before page-level handlers or Firebase code.
    document.addEventListener('click', (event) => {
      const button = event.target && event.target.closest
        ? event.target.closest('#callGetStartedButton')
        : null;
      if (!button) return;

      event.preventDefault();
      event.stopImmediatePropagation();

      const main = document.querySelector('main.wrap');
      const welcome = document.getElementById('callGetStarted');
      const choices = document.getElementById('callAuthChoices');
      const emailForm = document.getElementById('emailSignup');
      const phoneForm = document.getElementById('phoneSignup');
      const toggle = document.getElementById('toggleAuthMethod');
      const hint = document.getElementById('authMethodHint');
      const status = document.getElementById('callGetStartedStatus');

      if (!main || !welcome || !choices || !emailForm || !phoneForm || !toggle) {
        if (status) status.textContent = 'شروع کا صفحہ مکمل لوڈ نہیں ہوا۔ صفحہ دوبارہ کھولیں۔';
        return;
      }

      Array.from(main.children).forEach((section) => {
        if (section !== welcome && section !== choices && section !== emailForm && section !== phoneForm) {
          section.hidden = true;
        }
      });
      welcome.hidden = true;
      window.__rogoCallStarted = true;
      choices.hidden = false;
      emailForm.hidden = false;
      phoneForm.hidden = true;
      const lang = document.documentElement.lang === 'en' ? 'en' : 'ur';
      toggle.textContent = lang === 'en' ? 'Switch to phone number' : 'موبائل نمبر سے اکاؤنٹ بنائیں';
      if (hint) hint.textContent = lang === 'en'
        ? 'The email form is open. Use this button to switch to phone number.'
        : 'ای میل کا فارم کھلا ہے۔ اسی بٹن سے موبائل نمبر پر تبدیل کریں۔';
      if (status) status.textContent = '';
      choices.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, true);

    // One shared switch alternates between the two registration methods.
    document.addEventListener('click', (event) => {
      const toggle = event.target && event.target.closest
        ? event.target.closest('#toggleAuthMethod')
        : null;
      if (!toggle) return;

      const choices = document.getElementById('callAuthChoices');
      const emailForm = document.getElementById('emailSignup');
      const phoneForm = document.getElementById('phoneSignup');
      const hint = document.getElementById('authMethodHint');
      if (!choices || !emailForm || !phoneForm) return;

      event.preventDefault();
      event.stopImmediatePropagation();
      const showingEmail = !emailForm.hidden;
      emailForm.hidden = showingEmail;
      phoneForm.hidden = !showingEmail;
      const lang = document.documentElement.lang === 'en' ? 'en' : 'ur';
      toggle.textContent = showingEmail
        ? (lang === 'en' ? 'Switch to email' : 'ای میل سے اکاؤنٹ بنائیں')
        : (lang === 'en' ? 'Switch to phone number' : 'موبائل نمبر سے اکاؤنٹ بنائیں');
      if (hint) {
        hint.textContent = showingEmail
          ? (lang === 'en'
            ? 'The phone number form is open. Use this button to switch to email.'
            : 'موبائل نمبر کا فارم کھلا ہے۔ اسی بٹن سے ای میل پر تبدیل کریں۔')
          : (lang === 'en'
            ? 'The email form is open. Use this button to switch to phone number.'
            : 'ای میل کا فارم کھلا ہے۔ اسی بٹن سے موبائل نمبر پر تبدیل کریں۔');
      }
      choices.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachGetStartedHandler, { once: true });
  } else {
    attachGetStartedHandler();
  }
})();
