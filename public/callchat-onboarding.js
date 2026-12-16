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
    const profile = document.getElementById('callProfileStep');
    const hide = (node) => { if (node) node.hidden = true; };
    if (!main || !welcome || !start || !choices || !emailForm || !phoneForm || !profile) return;
    const appSections = Array.from(main.children).filter((node) =>
      ![welcome, choices, emailForm, phoneForm, profile].includes(node)
    );
    appSections.forEach(hide);
    hide(choices); hide(emailForm); hide(phoneForm); hide(profile);
    const showOnly = (node) => {
      [welcome, choices, emailForm, phoneForm, profile].forEach(hide);
      if (node) node.hidden = false;
      node?.scrollIntoView({behavior:'smooth',block:'start'});
    };
    document.addEventListener('click', (event) => {
      const trigger = event.target && typeof event.target.closest === 'function'
        ? event.target.closest('#callGetStartedButton') : null;
      if (!trigger) return;
      event.preventDefault(); showOnly(choices);
      const status = document.getElementById('callGetStartedStatus');
      if (status) status.textContent = 'اکاؤنٹ بنانے کا طریقہ منتخب کریں۔';
      trigger.setAttribute('aria-expanded', 'true'); window.__rogoCallStarted = true;
    }, true);
    document.getElementById('chooseGmailSignup')?.addEventListener('click', () => {
      showOnly(emailForm);
      document.getElementById('callGoogleSignup').hidden = true;
      document.getElementById('callEmailLinkSignup').hidden = false;
    });
    document.getElementById('chooseGoogleSignup')?.addEventListener('click', () => {
      showOnly(emailForm);
      document.getElementById('callGoogleSignup').hidden = false;
      document.getElementById('callEmailLinkSignup').hidden = true;
    });
    document.getElementById('choosePhoneSignup')?.addEventListener('click', () => showOnly(phoneForm));
    window.addEventListener('rogo-call-profile-ready', () => {
      if (window.__rogoCallStarted) appSections.forEach((node) => { node.hidden = false; });
    });
    const card = document.getElementById('callchatInstallCard');
    if (new URLSearchParams(location.search).get('embedded') === '1' && card) card.hidden = true;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();