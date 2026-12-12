import { getApps, initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, RecaptchaVerifier, signInWithPhoneNumber, getAdditionalUserInfo } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import { firebaseConfig } from './firebase-config.js';

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);
const css = document.createElement('style');
css.textContent = '#rogoAccountGate{margin:16px auto;padding:18px;border:1px solid #cbd5e1;border-radius:18px;background:#fff;max-width:900px}#rogoAccountGate .rg-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}#rogoAccountGate input{width:100%;padding:12px;border:1px solid #cbd5e1;border-radius:10px;margin:5px 0}#rogoAccountGate button{padding:10px 14px;border:0;border-radius:10px;background:#137b38;color:white;font-weight:700;margin:5px;cursor:pointer}#rogoAccountGate button:disabled{opacity:.5}#rogoAccountGate [role=status]{min-height:22px}';
document.head.append(css);
const gate=document.createElement('section');gate.id='rogoAccountGate';gate.innerHTML=`
<h2>RoGo Account</h2><p>Use one RoGo account across Rishta, Earning, Video and Call &amp; Chat.</p>
<div id="rgSigned" hidden><strong id="rgIdentity"></strong> <button id="rgLogout" type="button">Log out</button><p>Your account is shared across RoGo apps on this device.</p></div>
<div id="rgForms" class="rg-grid">
<div><h3>Email / Gmail</h3><label>Email address<input id="rgEmail" type="email" autocomplete="email" maxlength="254"></label><label>Password<input id="rgPassword" type="password" autocomplete="new-password" minlength="6" maxlength="128"></label><button id="rgCreate" type="button">Create account</button><button id="rgLogin" type="button">Log in</button></div>
<div><h3>Mobile number</h3><label>Phone number in international format<input id="rgPhone" type="tel" autocomplete="tel" placeholder="+923001234567"></label><div id="rgRecaptcha"></div><button id="rgSendOtp" type="button">Send SMS code</button><label>SMS verification code<input id="rgOtp" inputmode="numeric" autocomplete="one-time-code" maxlength="8"></label><button id="rgVerifyOtp" type="button" disabled>Verify and log in</button></div>
</div><p id="rgStatus" role="status" aria-live="polite">Sign in or create an account to use this app. Phone login requires a real SMS verification code.</p>`;
const main=document.querySelector('main');if(main)main.prepend(gate);else document.body.prepend(gate);
const $=id=>document.getElementById(id);let confirmation=null,recaptcha=null;
async function saveReferralForNewUser(user) {
 const inviterUid=new URLSearchParams(location.search).get('ref')||'';
 if(!user?.uid||!inviterUid||inviterUid===user.uid||inviterUid.length>128)return;
 try {
  const {getFirestore,doc,setDoc,serverTimestamp}=await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js');
  const db=getFirestore(app);
  await setDoc(doc(db,'referrals',user.uid),{uid:user.uid,inviterUid,status:'joined',joinedAt:serverTimestamp()});
 } catch(error) {
  console.warn('RoGo invite attribution was not saved:',error);
  status('اکاؤنٹ بن گیا، مگر دعوتی نسبت محفوظ نہیں ہو سکی۔ آپ کا اکاؤنٹ محفوظ ہے۔');
 }
}
const status=t=>$('rgStatus').textContent=t;
$('rgCreate').onclick=async()=>{const email=$('rgEmail').value.trim(),password=$('rgPassword').value;if(!email||password.length<6||password.length>128)return status('Enter a valid email and a password of 6–128 characters.');try{const credential=await createUserWithEmailAndPassword(auth,email,password);await saveReferralForNewUser(credential.user);status('Account created. You can now use the RoGo apps.')}catch(e){status(e.code==='auth/email-already-in-use'?'This email already has an account. Log in instead.':e.code==='auth/weak-password'?'Use a stronger password.':e.code==='auth/unauthorized-domain'?'This website domain is not authorized in Firebase Authentication.': 'Could not create account: '+e.code)}};
$('rgLogin').onclick=async()=>{const email=$('rgEmail').value.trim(),password=$('rgPassword').value;if(!email||!password)return status('Enter your email and password.');try{await signInWithEmailAndPassword(auth,email,password);status('You are logged in.')}catch(e){status(e.code==='auth/invalid-credential'?'Email or password is incorrect.':'Could not log in: '+e.code)}};
$('rgSendOtp').onclick=async()=>{const phone=$('rgPhone').value.trim();if(!/^\+[1-9]\d{7,14}$/.test(phone))return status('Enter a valid number with country code, e.g. +923001234567.');try{if(!recaptcha)recaptcha=new RecaptchaVerifier(auth,'rgRecaptcha',{size:'normal'});confirmation=await signInWithPhoneNumber(auth,phone,recaptcha);$('rgVerifyOtp').disabled=false;status('SMS code sent. Enter the code received on your phone.')}catch(e){status('SMS verification could not start: '+e.code+' — check Firebase phone sign-in and authorized domains.');try{await recaptcha?.clear()}catch{}recaptcha=null}};
$('rgVerifyOtp').onclick=async()=>{const code=$('rgOtp').value.trim();if(!confirmation||!code)return status('Request an SMS code and enter it first.');try{const credential=await confirmation.confirm(code);if(getAdditionalUserInfo(credential)?.isNewUser)await saveReferralForNewUser(credential.user);status('Phone number verified. You are logged in.')}catch(e){status('The SMS code is invalid or expired: '+e.code)}};
$('rgLogout').onclick=async()=>{await signOut(auth);status('You have logged out.')};
auth.onAuthStateChanged(user=>{ $('rgForms').hidden=!!user;$('rgSigned').hidden=!user;if(user)$('rgIdentity').textContent=user.email||user.phoneNumber||user.uid;});
