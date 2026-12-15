(() => {
  'use strict';
  function init() {
    if (document.documentElement.dataset.rogoGetStartedGuard === '1') return;
    document.documentElement.dataset.rogoGetStartedGuard = '1';
    const main = document.querySelector('main.wrap');
    const welcome = document.getElementById('callGetStarted');
    const start = document.getElementById('callGetStartedButton');
    const choices = document.getElementById('callAuthChoices');
    const email = document.getElementById('emailSignup');
    const phone = document.getElementById('phoneSignup');\n    const phoneForm = phone;
    const show = (node) => { if (node) node.hidden = false; };
    const hide = (node) => { if (node) node.hidden = true; };
    const lockOtherSections = () => {
      if (!main) return;
      Array.from(main.children).forEach((node) => {
        if (![welcome, choices, email, phone].includes(node)) node.hidden = true;
      });
    };
    if (!main || !welcome || !start || !choices || !email || !phone) return;
    lockOtherSections();
    hide(choices); hide(email); hide(phone);\n    phoneForm.hidden = true;

    // Delegate in the capture phase so taps on nested button content are
    // handled reliably on mobile browsers before other page click handlers.
    document.addEventListener('click', (event) => {
      const trigger = event.target && typeof event.target.closest === 'function'\n        ? event.target.closest('#callGetStartedButton')\n        : null;
      if (!trigger) return;
      event.preventDefault();
      hide(welcome); show(choices); hide(email); hide(phone);
      const status = document.getElementById('callGetStartedStatus');
      if (status) status.textContent = 'اکاؤنٹ بنانے کا طریقہ منتخب کریں۔';
      trigger.setAttribute('aria-expanded', 'true');
      choices.scrollIntoView({behavior:'smooth',block:'start'});
    }, true);

    document.getElementById('chooseGmailSignup')?.addEventListener('click', () => {
      hide(choices); show(email); hide(phone);
      email.scrollIntoView({behavior:'smooth',block:'start'});
      document.getElementById('callEmail')?.focus({preventScroll:true});
    });
    document.getElementById('choosePhoneSignup')?.addEventListener('click', () => {
      hide(choices); hide(email); show(phone);
      phone.scrollIntoView({behavior:'smooth',block:'start'});
      document.getElementById('phoneNumber')?.focus({preventScroll:true});
    });
    window.__rogoCallStarted = true;
    const card = document.getElementById('callchatInstallCard');
    if (new URLSearchParams(location.search).get('embedded') === '1' && card) card.hidden = true;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();