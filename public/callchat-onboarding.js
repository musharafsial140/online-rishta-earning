(() => {
 'use strict';
 function init(){
  if(document.documentElement.dataset.rogoGetStartedGuard==='2')return;
  document.documentElement.dataset.rogoGetStartedGuard='2';
  const main=document.querySelector('main.wrap'),welcome=document.getElementById('callGetStarted');
  const start=document.getElementById('callGetStartedButton'),choices=document.getElementById('callAuthChoices'),accountMenu=document.getElementById('callAccountActions'),loginChoices=document.getElementById('callLoginChoices');
  const emailForm=document.getElementById('emailSignup'),phoneForm=document.getElementById('phoneSignup');
  const profileStages=['callProfileNameStep','callProfileAboutStep','callProfileReviewStep'].map(id=>document.getElementById(id));
  const allNodes=[welcome,accountMenu,loginChoices,choices,emailForm,phoneForm,...profileStages];
  const hide=node=>{if(node)node.hidden=true};
  if(!main||allNodes.some(node=>!node))return;
  const appSections=Array.from(main.children).filter(node=>!allNodes.includes(node));
  appSections.forEach(hide);allNodes.forEach(hide);
  let current='welcome',stack=['welcome'],renderingPop=false;
  const routes={welcome,account:accountMenu,login:loginChoices,choices,google:emailForm,gmail:emailForm,phone:phoneForm,'phone-otp':phoneForm,'profile-name':profileStages[0],'profile-about':profileStages[1],'profile-review':profileStages[2]};
  function render(route,push=true){
   if(!routes[route])route='welcome';
   allNodes.forEach(hide);current=route;const node=routes[route];node.hidden=false;
   if(route==='phone'||route==='phone-otp'){
    const otp=document.getElementById('phoneOtpStep'),entry=document.getElementById('phoneStep');
    if(otp&&entry){otp.hidden=route!=='phone-otp';entry.hidden=route==='phone-otp'}
    for(const id of ['phoneSignupHeading','phoneSignupIntro','callIntroVideo'])document.getElementById(id)?.toggleAttribute('hidden',route==='phone-otp');
   }
   if(route==='google'||route==='gmail'){
    const google=document.getElementById('callGoogleSignup'),gmail=document.getElementById('callEmailLinkSignup');
    const instructions=document.getElementById('callGmailInstructions'),label=document.getElementById('callGmailLabel'),input=document.getElementById('callEmail');
    if(google)google.hidden=route!=='google';if(gmail)gmail.hidden=route!=='gmail';
    if(instructions)instructions.hidden=route!=='gmail';if(label)label.hidden=route!=='gmail';if(input)input.hidden=route!=='gmail';
    if(route==='gmail')input?.focus();
   }
   node.scrollIntoView({behavior:'smooth',block:'start'});
   if(push&&!renderingPop){stack.push(route);history.pushState({rogoCallRoute:route},'',location.pathname+location.search+'#call-'+route)}
  }
  function back(){if(stack.length>1)history.back();else render('account')}
  history.replaceState({rogoCallRoute:'welcome'},'',location.pathname+location.search+'#call-welcome');render('welcome',false);
  document.addEventListener('click',event=>{const button=event.target&&typeof event.target.closest==='function'?event.target.closest('#callGetStartedButton'):null;if(!button)return;event.preventDefault();if(window.__rogoCallProfileReady){appSections.forEach(n=>{n.hidden=false});allNodes.forEach(hide);return;}render('account')}, true);
  document.getElementById('callCreateNewAccount')?.addEventListener('click',async()=>{window.__rogoCallAuthIntent='create';window.__rogoCallAuthChosen=false;try{await clearPreviousAccount();render('phone')}catch{const s=document.getElementById('callGetStartedStatus');if(s)s.textContent='پچھلا اکاؤنٹ بند نہیں ہو سکا؛ دوبارہ کوشش کریں۔'}});
  document.getElementById('callOpenExistingLogin')?.addEventListener('click',()=>{window.__rogoCallAuthIntent='login';render('login')});
  document.getElementById('callLoginBack')?.addEventListener('click',back);
  document.getElementById('callLoginGoogle')?.addEventListener('click',()=>document.getElementById('chooseGoogleSignup')?.click());
  document.getElementById('callLoginGmail')?.addEventListener('click',()=>document.getElementById('chooseGmailSignup')?.click());
  document.getElementById('callLoginPhone')?.addEventListener('click',()=>document.getElementById('choosePhoneSignup')?.click());
  async function clearPreviousAccount(){if(window.rogoCallSignOut)await window.rogoCallSignOut()}
  document.getElementById('chooseGoogleSignup')?.addEventListener('click',async()=>{try{await clearPreviousAccount();window.__rogoCallAuthChosen=true;render('google')}catch{const s=document.getElementById('callGetStartedStatus');if(s)s.textContent='اکاؤنٹ تبدیل نہیں ہو سکا؛ دوبارہ کوشش کریں۔'}});
  document.getElementById('chooseGmailSignup')?.addEventListener('click',async()=>{try{await clearPreviousAccount();window.__rogoCallAuthChosen=false;render('gmail')}catch{const s=document.getElementById('callGetStartedStatus');if(s)s.textContent='اکاؤنٹ تبدیل نہیں ہو سکا؛ دوبارہ کوشش کریں۔'}});
  document.getElementById('choosePhoneSignup')?.addEventListener('click',async()=>{try{await clearPreviousAccount();window.__rogoCallAuthChosen=false;render('phone')}catch{const s=document.getElementById('callGetStartedStatus');if(s)s.textContent='اکاؤنٹ تبدیل نہیں ہو سکا؛ دوبارہ کوشش کریں۔'}});
  document.getElementById('backToCallAuthChoicesEmail')?.addEventListener('click',()=>{document.getElementById('callGoogleSignup').hidden=false;document.getElementById('callEmailLinkSignup').hidden=false;back()});
  document.getElementById('backToCallAuthChoicesPhone')?.addEventListener('click',back);
  document.getElementById('backToCallAuthChoicesProfile')?.addEventListener('click',async()=>{try{window.__rogoCallAuthChosen=false;await clearPreviousAccount();stack=['account'];history.replaceState({rogoCallRoute:'account'},'',location.pathname+location.search+'#call-account');render('account',false)}catch{const s=document.getElementById('signupStatus');if(s)s.textContent='اکاؤنٹ سے واپسی نہیں ہو سکی؛ دوبارہ کوشش کریں۔'}});
  document.getElementById('backToPhoneFromOtp')?.addEventListener('click',()=>render('phone'));
  document.getElementById('callProfileNameNext')?.addEventListener('click',()=>render('profile-about'));
  document.getElementById('callProfileAboutBack')?.addEventListener('click',back);
  document.getElementById('callProfileAboutNext')?.addEventListener('click',()=>render('profile-review'));
  document.getElementById('callProfileReviewBack')?.addEventListener('click',back);
  const otp=document.getElementById('phoneOtpStep');if(otp)new MutationObserver(()=>{if(!otp.hidden&&current==='phone')render('phone-otp')}).observe(otp,{attributes:true,attributeFilter:['hidden']});
  window.addEventListener('rogo-call-auth-complete',()=>{if(window.__rogoCallProfileReady){appSections.forEach(n=>{n.hidden=false});allNodes.forEach(hide)}else render('profile-name')});
  window.addEventListener('rogo-call-profile-ready',()=>{if(window.__rogoCallProfileReady){appSections.forEach(n=>{n.hidden=false});allNodes.forEach(hide)}});
  window.addEventListener('popstate',event=>{const route=event.state?.rogoCallRoute;renderingPop=true;if(route&&routes[route]){current=route;const index=stack.lastIndexOf(route);stack=index>=0?stack.slice(0,index+1):[route];render(route,false)}else if(stack.length>1){stack.pop();render(stack[stack.length-1],false)}else render('welcome',false);renderingPop=false});
  if(window.__rogoCallProfileReady){appSections.forEach(n=>{n.hidden=false});allNodes.forEach(hide)}else if(window.__rogoCallAuthVerified)render('choices',false);
  const card=document.getElementById('callchatInstallCard');if(new URLSearchParams(location.search).get('embedded')==='1'&&card)card.hidden=true;
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();

 // Load the Call & Chat-specific complete English translation layer after the shared language switcher.
 const languageScript=document.createElement('script');languageScript.src='/callchat-language.js?v=2';languageScript.defer=true;document.head.append(languageScript);
})();