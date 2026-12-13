(() => {
  'use strict';

  function attachGetStartedHandler() {
    if (document.documentElement.dataset.rogoGetStartedGuard === '1') return;
    document.documentElement.dataset.rogoGetStartedGuard = '1';

    // Capture the tap before page-level handlers. This keeps the first screen
    // responsive even if an unrelated Firebase module fails to initialize.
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
        if (section !== welcome && section !== phoneForm) section.hidden = true;
      });
      welcome.hidden = true;
      phoneForm.hidden = true;
      emailForm.hidden = true;
      choices.hidden = false;
      toggle.textContent = 'Gmail سے اکاؤنٹ بنائیں';
      if (hint) hint.textContent = 'ایک ہی بٹن دبائیں؛ اگلی بار یہی بٹن موبائل اور Gmail کے درمیان تبدیل ہوگا۔';
      if (status) status.textContent = '';
      choices.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachGetStartedHandler, { once: true });
  } else {
    attachGetStartedHandler();
  }
})();
