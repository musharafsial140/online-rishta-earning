(() => {
 'use strict';
 function init(){
  if(document.documentElement.dataset.rogoGetStartedGuard==='1')return;
  document.documentElement.dataset.rogoGetStartedGuard='1';
  const main=document.querySelector('main.wrap'),welcome=document.getElementById('callGetStarted');
  const start=document.getElementById('callGetStartedButton'),choices=document.getElementById('callAuthChoices');
  const emailForm=document.getElementById('emailSignup'),phoneForm=document.getElementById('phoneSignup');
  const profileStages=['callProfileNameStep','callProfileAboutStep','callProfileReviewStep'].map(id=>document.getElementById(id));
  const hide=node=>{if(node)node.hidden=true};
  if(!main||!welcome||!start||!choices||!emailForm||!phoneForm||profileStages.some(node=>!node))return;
  const onboardingNodes=[welcome,choices,emailForm,phoneForm,...profileStages];
  const appSections=Array.from(main.children).filter(node=>!onboardingNodes.includes(node));
  appSections.forEach(hide);onboardingNodes.forEach(hide);welcome.hidden=false;
  const showOnly=node=>{onboardingNodes.forEach(hide);if(node)node.hidden=false;node?.scrollIntoView({behavior:'smooth',block:'start'})};
  document.addEventListener('click', event =>{
   const trigger=event.target&&typeof event.target.closest==='function'?event.target.closest('#callGetStartedButton'):null;
   if(!trigger)return;event.preventDefault();showOnly(choices);
   const status=document.getElementById('callGetStartedStatus');if(status)status.textContent='اکاؤنٹ بنانے کا طریقہ منتخب کریں۔';
   trigger.setAttribute('aria-expanded','true');window.__rogoCallStarted=true;
  }, true);
  document.getElementById('chooseGmailSignup')?.addEventListener('click',()=>{
   showOnly(emailForm);document.getElementById('callGoogleSignup').hidden=true;document.getElementById('callEmailLinkSignup').hidden=false;
  });
  document.getElementById('chooseGoogleSignup')?.addEventListener('click',()=>{
   showOnly(emailForm);document.getElementById('callGoogleSignup').hidden=false;document.getElementById('callEmailLinkSignup').hidden=true;
  });
  document.getElementById('choosePhoneSignup')?.addEventListener('click',()=>showOnly(phoneForm));
  if(window.__rogoCallProfileReady){appSections.forEach(node=>{node.hidden=false});onboardingNodes.forEach(hide)}
  else if(window.__rogoCallAuthVerified){showOnly(profileStages[0])}
  window.addEventListener('rogo-call-profile-ready',()=>{
   if(window.__rogoCallProfileReady){appSections.forEach(node=>{node.hidden=false});onboardingNodes.forEach(hide)}
  });
  const card=document.getElementById('callchatInstallCard');
  if(new URLSearchParams(location.search).get('embedded')==='1'&&card)card.hidden=true;
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();