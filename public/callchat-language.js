(() => {
 'use strict';
 const en = new Map(Object.entries({
  'ہوم':'Home',
  'خوش آمدید! پہلے اکاؤنٹ بنانے کا طریقہ منتخب کریں، پھر تصدیق کے بعد اپنی پروفائل مکمل کریں۔':'Welcome! First choose how you want to create your account. After verification, complete your profile.',
  'نیا اکاؤنٹ بنائیں':'Create New Account',
  'شروع کریں':'Get Started',
  'روگو کال اور چیٹ میں خوش آمدید':'Welcome to RoGo Call & Chat',
  'بتائیں آپ نیا اکاؤنٹ بنانا چاہتے ہیں یا اپنے پہلے سے موجود اکاؤنٹ میں داخل ہونا چاہتے ہیں؟':'Choose whether you want to create a new account or log in to an existing one.',
  'پہلے سے موجود اکاؤنٹ میں لاگ اِن کریں':'Log in to your existing account',
  'اپنا وہی طریقہ منتخب کریں جس سے آپ نے اکاؤنٹ بنایا تھا۔':'Choose the same method you used when you created your account.',
  'پہلے سے اکاؤنٹ ہے؟':'Already have an account?',
  '← واپس':'← Back',
  'Gmail یا فون کی تصدیق اسی ایڈریس/نمبر سے کریں جو پہلے اکاؤنٹ کے ساتھ استعمال کیا تھا۔':'Verify with the same email address or phone number linked to your existing account.',
  'نیا اکاؤنٹ بنانے کا طریقہ':'Choose a sign-up method',
  'اپنے پہلے سے موجود اکاؤنٹ میں داخل ہوں':'Log in to your existing account',
  'Google سے Login':'Log in with Google',
  'Gmail تصدیقی لنک سے Login':'Log in with Gmail verification link',
  'موبائل نمبر OTP سے Login':'Log in with mobile OTP',
  'Google یا مفت Gmail تصدیق؛ موبائل نمبر فی الحال لازمی نہیں۔':'Google or free Gmail verification; a mobile number is not required at this time.',
  'اکاؤنٹ بنانے کا طریقہ':'Choose a sign-up method',
  'ایک طریقہ منتخب کریں۔ تصدیق کے بعد ہی پروفائل کھلے گی۔':'Choose one method. Your profile will open only after verification.',
  'Google سے جاری رکھیں':'Continue with Google',
  'Gmail تصدیقی لنک':'Gmail verification link',
  'موبائل نمبر پر OTP بھیجیں':'Send an OTP to mobile',
  'Facebook — جلد دستیاب ہوگا':'Facebook — Coming soon',
  'نوٹ: فون پر SMS OTP بھیجنے کے لیے Firebase میں Billing فعال ہونا ضروری ہے۔ مفت Spark پلان پر SMS OTP دستیاب نہیں؛ کوئی فرضی OTP نہیں دکھایا جائے گا۔':'Note: Firebase Billing must be enabled to send SMS OTPs. SMS OTP is not available on the free Spark plan. No fake OTP will be shown.',
  'نیا اکاؤنٹ بنائیں':'Create New Account',
  'Google کے ساتھ جاری رکھیں':'Continue with Google',
  'Google اکاؤنٹ سے فوری اور محفوظ لاگ اِن کریں، یا نیچے Gmail تصدیقی لنک استعمال کریں۔':'Sign in quickly and securely with Google, or use the Gmail verification link below.',
  'یا اپنا Gmail درج کریں۔ مفت تصدیقی لنک آپ کے Inbox میں بھیجا جائے گا۔':'Or enter your Gmail address. A free verification link will be sent to your inbox.',
  'Gmail ایڈریس':'Gmail address',
  'مفت Gmail تصدیق':'Free Gmail verification',
  'Gmail پر تصدیقی لنک بھیجیں':'Send Gmail verification link',
  'Gmail درج کریں اور تصدیقی لنک بھیجیں دبائیں۔ پھر Inbox یا Spam کھول کر لنک پر کلک کریں۔':'Enter your Gmail address and select Send verification link. Then open your Inbox or Spam folder and click the link.',
  'پہلے سے اکاؤنٹ ہے؟ لاگ اِن کریں':'Already have an account? Log in',
  'پاس ورڈ':'Password',
  'پاس ورڈ دکھائیں':'Show password',
  'پاس ورڈ چھپائیں':'Hide password',
  'لاگ اِن کریں':'Log in',
  '← اکاؤنٹ کا طریقہ تبدیل کریں':'← Change sign-up method',
  'پہلے سے اکاؤنٹ ہے؟ لاگ اِن':'Already have an account? Log in',
  'میں نے ای میل تصدیق کر دی':'I have verified my email',
  'ایپ انسٹال کریں':'Install app',
  'RoGo انسٹال کریں':'Install RoGo',
  'شناخت کی تصدیق (KYC)':'Identity Verification (KYC)',
  'شناخت کی تصدیق':'Identity Verification',
  'KYC فی الحال بند ہے':'KYC is currently locked',
  'KYC بعد میں آپ کی واضح اجازت سے فعال ہوگا۔ ابھی کوئی شناختی دستاویز اپلوڈ یا جمع نہیں ہوگی۔ فعال ہونے پر صرف مجاز منتظمین تصدیق دیکھ سکیں گے۔':'KYC will be enabled later only with your explicit consent. No identity documents can be uploaded or submitted now. When enabled, only authorized administrators will be able to review verification records.',
  'روگو کال اور چیٹ — آڈیو اور ویڈیو کال':'RoGo Call & Chat — Audio and Video Calls',
  'آف لائن کال ہر فاصلے پر یقینی نہیں؛ یہ آس پاس موجود فعال ڈیوائسز، ریڈیو رینج اور نیٹ ورک کی دستیابی پر منحصر ہوگی۔':'Offline calls are not guaranteed at every distance. They depend on nearby participating devices, radio range, and network availability.',
  'Made in Pakistan 🇵🇰 | Created by Musharaf Sial | Burewala | 0341xxx4240 | RoGo Call & Chat':'Made in Pakistan 🇵🇰 | Created by Musharaf Sial | Burewala | 0341xxx4240 | RoGo Call & Chat',
  'واپس':'Back','اگلا':'Next','منسوخ کریں':'Cancel','محفوظ کریں':'Save',
  'اپنا نام لکھیں':'Enter your name','اپنے بارے میں مختصر تعارف':'Write a short introduction about yourself',
  'پروفائل بنائیں':'Create Profile','پروفائل محفوظ کریں':'Save Profile',
  'موبائل نمبر':'Mobile number','ملک منتخب کریں':'Select country','6 ہندسوں کا کوڈ':'6-digit code',
  'OTP بھیجیں':'Send OTP','تصدیق کریں':'Verify','دوبارہ کوڈ بھیجیں':'Resend code',
  'اکاؤنٹ تبدیل نہیں ہو سکا؛ دوبارہ کوشش کریں۔':'Could not switch accounts. Please try again.',
  'پروفائل محفوظ نہیں ہو سکی۔':'Could not save the profile.',
  'معلومات درست درج کریں۔':'Please enter valid information.',
  'اگر انسٹال کا باکس نہ آئے تو Chrome کے ⋮ مینو میں Install app یا Add to Home Screen منتخب کریں۔ iPhone پر Share → Add to Home Screen استعمال کریں۔':'If no install prompt appears, open Chrome’s ⋮ menu and select Install app or Add to Home Screen. On iPhone, use Share → Add to Home Screen.',
  'RoGo Call & Chat کی انسٹالیشن شروع ہوگئی۔':'RoGo Call & Chat installation has started.',
  'انسٹالیشن منسوخ ہوگئی۔':'Installation was cancelled.',
  'انسٹالیشن شروع نہیں ہو سکی؛ Chrome مینو سے Install app منتخب کریں۔':'Installation could not start. Select Install app from the Chrome menu.',
  'RoGo Call & Chat انسٹال ہو گئی۔':'RoGo Call & Chat has been installed.'
 }));
 const lang=()=>document.documentElement.lang==='en'?'en':'ur';
 const original=node=>node.__rogoOriginal??node.__rogoCallOriginal??(node.__rogoCallOriginal=node.nodeValue);
 function translate(root=document.body){
  if(lang()!=='en')return;
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  let n;while((n=walker.nextNode())){
   if(n.parentElement?.closest('script,style,textarea,[data-no-translate]'))continue;
   const raw=original(n),key=raw.trim(),value=en.get(key);
   if(value)n.nodeValue=raw.replace(key,value);
  }
 }
 function apply(){if(lang()==='en')translate();else{
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
  while((n=walker.nextNode()))if(n.__rogoOriginal!==undefined)n.nodeValue=n.__rogoOriginal;else if(n.__rogoCallOriginal!==undefined)n.nodeValue=n.__rogoCallOriginal;
 }}
 document.addEventListener('rogo:languagechange',apply);
 new MutationObserver(records=>{if(lang()!=='en')return;for(const r of records)for(const n of r.addedNodes)if(n.nodeType===Node.TEXT_NODE){const raw=original(n),value=en.get(raw.trim());if(value)n.nodeValue=raw.replace(raw.trim(),value)}else if(n.nodeType===Node.ELEMENT_NODE)translate(n)}).observe(document.body,{childList:true,subtree:true});
 apply();
})();