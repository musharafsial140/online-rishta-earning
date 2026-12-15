(() => {
  'use strict';
  function init() {
    if (document.documentElement.dataset.rogoGetStartedGuard === '1') return;
    document.documentElement.dataset.rogoGetStartedGuard = '1';
    const main = document.querySelector('main.wrap');
    const welcome = document.getElementById('callGetStarted');
    const start = document.getElementById('callGetStartedButton');
    const choices = document.getElementById('callAuthChoices');
    const emailForm = document.getElementById('emailSignup');
    const phoneForm = document.getElementById('phoneSignup');
    const hide = (node) => { if (node) node.hidden = true; };
    if (!main || !welcome || !start || !choices || !emailForm || !phoneForm) return;
    Array.from(main.children).forEach((node) => {
      if (![welcome, choices, emailForm, phoneForm].includes(node)) node.hidden = true;
    });
    hide(choices);
    hide(emailForm);
    phoneForm.hidden = true;

    // Capture the tap at document level so mobile clicks on nested button
    // content reliably open the single, passwordless Gmail registration step.
    document.addEventListener('click', (event) => {
      const trigger = event.target && typeof event.target.closest === 'function'
        ? event.target.closest('#callGetStartedButton')
        : null;
      if (!trigger) return;
      event.preventDefault();
      hide(welcome);
      hide(choices);
      emailForm.hidden = false;
      phoneForm.hidden = true;
      const status = document.getElementById('callGetStartedStatus');
      if (status) status.textContent = 'اپنا Gmail درج کریں اور مفت تصدیقی لنک حاصل کریں۔';
      trigger.setAttribute('aria-expanded', 'true');
      emailForm.scrollIntoView({behavior:'smooth',block:'start'});
      document.getElementById('callEmail')?.focus({preventScroll:true});
    }, true);

    window.__rogoCallStarted = true;
    const card = document.getElementById('callchatInstallCard');
    if (new URLSearchParams(location.search).get('embedded') === '1' && card) card.hidden = true;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();