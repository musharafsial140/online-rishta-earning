import{getApps,initializeApp}from'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import{getAuth,onAuthStateChanged}from'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import{getFirestore,doc,setDoc,deleteDoc,serverTimestamp}from'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';
import{getMessaging,getToken,deleteToken,isSupported}from'https://www.gstatic.com/firebasejs/11.6.0/firebase-messaging.js';
import{firebaseConfig,firebaseVapidKey}from'./firebase-config.js';
const app=getApps().length?getApps()[0]:initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app);
const panel=document.createElement('section');panel.id='callchatDeviceNotifications';panel.className='card';panel.hidden=true;
panel.innerHTML='<h3>آنے والی کال کی نوٹیفیکیشن</h3><p>اجازت دینے پر اس ڈیوائس پر RoGo کی آنے والی آڈیو اور ویڈیو کال کی اطلاع مل سکتی ہے۔ آپ اسے کسی بھی وقت بند کر سکتے ہیں۔</p><button id="callchatPushOn" type="button">کال نوٹیفیکیشن آن کریں</button><button id="callchatPushOff" type="button" hidden>نوٹیفیکیشن آف کریں</button><p id="callchatPushStatus" role="status" aria-live="polite"></p>';
document.querySelector('main')?.append(panel);
const $=id=>document.getElementById(id);
let activeUid=null,authRevision=0;
function status(message){$('callchatPushStatus').textContent=message}
async function refresh(user){
 const revision=++authRevision;
 const nextUid=user?.uid||null;
 const savedUid=localStorage.getItem('rogoCallChatFcmUid');
 const savedToken=localStorage.getItem('rogoCallChatFcmToken');
 if(savedUid&&savedUid!==nextUid){
  localStorage.removeItem('rogoCallChatFcmToken');
  localStorage.removeItem('rogoCallChatFcmUid');
  try{if(savedToken)await deleteDoc(doc(db,'callChatNotificationTokens',savedToken))}catch{}
  if(revision!==authRevision)return;
  try{await deleteToken(getMessaging(app))}catch{}
  if(revision!==authRevision)return;
  if(!nextUid)status('لاگ آؤٹ کے بعد اس ڈیوائس کی کال نوٹیفکیشن منسوخ کر دی گئی ہیں۔');
 }
 if(revision!==authRevision)return;
 activeUid=nextUid;
 panel.hidden=!user;
 if(!user)return;
 const enabled=localStorage.getItem('rogoCallChatFcmUid')===user.uid&&!!localStorage.getItem('rogoCallChatFcmToken')&&('Notification'in window)&&Notification.permission==='granted';
 $('callchatPushOn').hidden=enabled;$('callchatPushOff').hidden=!enabled;
 if(enabled){
  status('اس ڈیوائس پر کال نوٹیفیکیشن آن ہیں۔');
  // A previously opted-in device may receive a rotated FCM token. Refresh it
  // quietly on sign-in/page load and keep the Firestore token owner-scoped.
  try{
   if(await isSupported()&&revision===authRevision&&auth.currentUser?.uid===user.uid){
    const registration=await navigator.serviceWorker.register('/firebase-messaging-sw.js',{scope:'/firebase-messaging/'});
    const freshToken=await getToken(getMessaging(app),{vapidKey:firebaseVapidKey,serviceWorkerRegistration:registration});
    if(revision!==authRevision||auth.currentUser?.uid!==user.uid)return;
    if(freshToken&&freshToken!==savedToken){
     await setDoc(doc(db,'callChatNotificationTokens',freshToken),{uid:user.uid,token:freshToken,updatedAt:serverTimestamp()});
     if(revision!==authRevision||auth.currentUser?.uid!==user.uid)return;
     if(savedToken)try{await deleteDoc(doc(db,'callChatNotificationTokens',savedToken))}catch{}
     if(revision!==authRevision||auth.currentUser?.uid!==user.uid)return;
     localStorage.setItem('rogoCallChatFcmToken',freshToken);
     localStorage.setItem('rogoCallChatFcmUid',user.uid);
    }
   }
  }catch(error){if(revision===authRevision)status('کال نوٹیفیکیشن آن ہیں؛ ڈیوائس ٹوکن کی تازہ کاری بعد میں دوبارہ ہوگی۔')}
 }
 else if(!('Notification'in window)||!('serviceWorker'in navigator))status('یہ براؤزر Push نوٹیفیکیشن سپورٹ نہیں کرتا۔');
 else if(Notification.permission==='denied')status('براؤزر کی سیٹنگ میں نوٹیفیکیشن اجازت بند ہے۔');
 else if(!firebaseVapidKey||firebaseVapidKey.length<80)status('Firebase Web Push Key دستیاب نہیں۔');
 else status('کال کی اطلاع حاصل کرنے کے لیے اجازت آن کریں۔');
}
$('callchatPushOn').addEventListener('click',async()=>{
 const user=auth.currentUser;if(!user)return status('پہلے اپنے RoGo اکاؤنٹ میں لاگ اِن کریں۔');
 const button=$('callchatPushOn');button.disabled=true;
 try{
  if(!(await isSupported()))throw new Error('اس براؤزر میں Firebase Push سپورٹ نہیں ہے۔');
  if(await Notification.requestPermission()!=='granted')throw new Error('نوٹیفیکیشن کی اجازت نہیں ملی۔');
  const registration=await navigator.serviceWorker.register('/firebase-messaging-sw.js',{scope:'/firebase-messaging/'});
  const token=await getToken(getMessaging(app),{vapidKey:firebaseVapidKey,serviceWorkerRegistration:registration});
  if(!token)throw new Error('اس ڈیوائس کے لیے Push Token نہیں ملا۔');
  await setDoc(doc(db,'callChatNotificationTokens',token),{uid:user.uid,token,updatedAt:serverTimestamp()});
  localStorage.setItem('rogoCallChatFcmToken',token);localStorage.setItem('rogoCallChatFcmUid',user.uid);
  status('اس ڈیوائس پر آنے والی کال کی نوٹیفیکیشن آن ہو گئی ہیں۔');
 }catch(error){status('نوٹیفیکیشن فعال نہیں ہو سکیں: '+(error?.message||'نامعلوم خرابی'))}
 finally{button.disabled=false;await refresh(auth.currentUser)}
});
$('callchatPushOff').addEventListener('click',async()=>{
 const token=localStorage.getItem('rogoCallChatFcmToken');const user=auth.currentUser;
 let cleanupError=null;
 try{
  if(token&&user)await deleteDoc(doc(db,'callChatNotificationTokens',token));
 }catch(error){cleanupError=error}
 try{await deleteToken(getMessaging(app))}catch(error){cleanupError=cleanupError||error}
 localStorage.removeItem('rogoCallChatFcmToken');localStorage.removeItem('rogoCallChatFcmUid');
 status(cleanupError?'اس ڈیوائس پر نوٹیفیکیشن بند کر دی گئی ہیں؛ سرور پر پرانا ٹوکن اگلی صفائی میں حذف ہوگا۔':'اس ڈیوائس کے لیے کال نوٹیفیکیشن بند کر دی گئی ہیں۔');
 await refresh(auth.currentUser);
});
onAuthStateChanged(auth,refresh);
