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
      const choices = document.getElementById('callAuthChoices');
      const emailForm = document.getElementById('emailSignup');
      const phoneForm = document.getElementById('phoneSignup');
      const status = document.getElementById('callGetStartedStatus');

      if (!main || !welcome || !phoneForm) {
        if (status) status.textContent = 'شروع کا صفحہ مکمل لوڈ نہیں ہوا۔ صفحہ دوبارہ کھولیں۔';
        return;
      }

      Array.from(main.children).forEach((section) => {
        if (section !== welcome && section !== phoneForm) section.hidden = true;
      });
      welcome.hidden = true;
      if (choices) choices.hidden = true;
      if (emailForm) emailForm.hidden = true;
      phoneForm.hidden = false;
      window.__rogoCallStarted = true;
      if (status) status.textContent = '';
      phoneForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
      document.getElementById('phoneNumber')?.focus({ preventScroll: true });
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachGetStartedHandler, { once: true });
  } else {
    attachGetStartedHandler();
  }
})();
