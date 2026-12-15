(() => {
  'use strict';

  function attachGetStartedHandler() {
    if (document.documentElement.dataset.rogoGetStartedGuard === '1') return;
    document.documentElement.dataset.rogoGetStartedGuard = '1';

    document.addEventListener('click', (event) => {
      const button = event.target && event.target.closest
        ? event.target.closest('#callGetStartedButton')
        : null;
      if (!button) return;

      event.preventDefault();
      event.stopImmediatePropagation();

      const main = document.querySelector('main.wrap');
      const welcome = document.getElementById('callGetStarted');
      const emailForm = document.getElementById('emailSignup');
      const phoneForm = document.getElementById('phoneSignup');
      const status = document.getElementById('callGetStartedStatus');
      const emailStatus = document.getElementById('callEmailLinkStatus');
      const emailInput = document.getElementById('callEmail');

      if (!main || !welcome || !emailForm || !emailInput) {
        if (status) status.textContent = 'شروع کا صفحہ مکمل لوڈ نہیں ہوا۔ صفحہ دوبارہ کھولیں۔';
        return;
      }

      // Free-plan flow: verify the account by Gmail link; collect the mobile
      // number later as private, unverified contact data. Never start SMS OTP.
      Array.from(main.children).forEach((section) => {
        if (section !== welcome && section !== emailForm) section.hidden = true;
      });
      welcome.hidden = true;
      emailForm.hidden = false;
      if (phoneForm) phoneForm.hidden = true;
      window.__rogoCallStarted = true;

      if (emailStatus) {
        emailStatus.textContent = 'Gmail کے Inbox یا Spam میں تصدیقی لنک کھولیں۔ پروفائل کے اگلے مرحلے میں موبائل نمبر رابطے کے لیے محفوظ ہوگا؛ SMS یا OTP نہیں بھیجا جائے گا۔';
      }
      if (status) status.textContent = '';
      emailForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
      emailInput.focus({ preventScroll: true });
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachGetStartedHandler, { once: true });
  } else {
    attachGetStartedHandler();
  }
})();
