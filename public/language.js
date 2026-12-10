/* RoGo multilingual interface: Urdu, English and Hindi */
(() => {
  const translations = {
    "ایپ انسٹال کریں": { en: "Install App", hi: "ऐप इंस्टॉल करें" },
    "واپس ہوم": { en: "Back to Home", hi: "होम पर वापस जाएँ" },
    "منظور شدہ رشتے": { en: "Approved Profiles", hi: "स्वीकृत रिश्ते" },
    "صرف ایڈمن کی منظور کردہ پروفائلز یہاں دکھائی جاتی ہیں۔": { en: "Only profiles approved by an admin are shown here.", hi: "यहाँ केवल एडमिन द्वारा स्वीकृत प्रोफ़ाइल दिखाई जाती हैं।" },
    "صوبہ": { en: "Province / State", hi: "प्रांत / राज्य" },
    "ضلع": { en: "District", hi: "ज़िला" },
    "تحصیل": { en: "Tehsil", hi: "तहसील" },
    "شہر / قصبہ": { en: "City / Town", hi: "शहर / कस्बा" },
    "چک / گاؤں": { en: "Village", hi: "गाँव" },
    "تعلیم": { en: "Education", hi: "शिक्षा" },
    "پیشہ": { en: "Profession", hi: "पेशा" },
    "جنس": { en: "Gender", hi: "लिंग" },
    "منتخب کریں": { en: "Select", hi: "चुनें" },
    "تمام صوبے": { en: "All Regions", hi: "सभी क्षेत्र" },
    "سب": { en: "All", hi: "सभी" },
    "مرد": { en: "Male", hi: "पुरुष" },
    "عورت": { en: "Female", hi: "महिला" },
    "خواجہ سرا": { en: "Transgender", hi: "ट्रांसजेंडर" },
    "پروفائل تلاش کریں": { en: "Search Profiles", hi: "प्रोफ़ाइल खोजें" },
    "تمام فلٹر صاف کریں": { en: "Clear All Filters", hi: "सभी फ़िल्टर हटाएँ" },
    "پروفائل لوڈ ہو رہے ہیں…": { en: "Loading profiles…", hi: "प्रोफ़ाइल लोड हो रही हैं…" },
    "نام": { en: "Name", hi: "नाम" },
    "عمر": { en: "Age", hi: "उम्र" },
    "پاس ورڈ": { en: "Password", hi: "पासवर्ड" },
    "پاس ورڈ دکھائیں": { en: "Show Password", hi: "पासवर्ड दिखाएँ" },
    "پاس ورڈ چھپائیں": { en: "Hide Password", hi: "पासवर्ड छिपाएँ" },
    "ای میل": { en: "Email", hi: "ईमेल" },
    "لاگ اِن": { en: "Log In", hi: "लॉग इन" },
    "اکاؤنٹ بنائیں": { en: "Create Account", hi: "खाता बनाएँ" },
    "پروفائل محفوظ کریں": { en: "Save Profile", hi: "प्रोफ़ाइल सेव करें" },
    "پروفائل جمع کروائیں": { en: "Submit Profile", hi: "प्रोफ़ाइल जमा करें" },
    "اختیاری": { en: "Optional", hi: "वैकल्पिक" },
    "اپنا پیغام لکھیں": { en: "Write your message", hi: "अपना संदेश लिखें" },
    "پیغام بھیجیں": { en: "Send Message", hi: "संदेश भेजें" },
    "گفتگو": { en: "Chat", hi: "चैट" },
    "ہوم": { en: "Home", hi: "होम" },
    "طریقہ استعمال سیکھیں": { en: "How to Use", hi: "इस्तेमाल करना सीखें" },
    "چاروں RoGo ایپس کا نیا ڈیزائن دیکھیں": { en: "Explore the Four RoGo Apps", hi: "चारों RoGo ऐप का डिज़ाइन देखें" },
    "رشتہ شروع کریں ↗": { en: "Get Started ↗", hi: "शुरू करें ↗" },
    "تفصیل دیکھیں ↗": { en: "Explore ↗", hi: "विवरण देखें ↗" },
    "ویڈیو دیکھیں اور شیئر کریں ↗": { en: "Watch and Share Videos ↗", hi: "वीडियो देखें और साझा करें ↗" },
    "پیغام رسانی کھولیں ↗": { en: "Open Messaging ↗", hi: "मैसेजिंग खोलें ↗" },
    "صرف 18 سال یا اس سے زیادہ عمر کے افراد کے لیے۔": { en: "For adults aged 18 and above.", hi: "केवल 18 वर्ष या उससे अधिक उम्र के लोगों के लिए।" }
  };
  const langs = ['ur','en','hi'];
  const labels = {ur:'اردو',en:'English',hi:'हिन्दी'};
  const countries = [
    ['PK','Pakistan','پاکستان','पाकिस्तान','+92'],['IN','India','بھارت','भारत','+91'],['SA','Saudi Arabia','سعودی عرب','सऊदी अरब','+966'],['AE','United Arab Emirates','متحدہ عرب امارات','संयुक्त अरब अमीरात','+971'],['QA','Qatar','قطر','क़तर','+974'],['KW','Kuwait','کویت','कुवैत','+965'],['OM','Oman','عمان','ओमान','+968'],['BH','Bahrain','بحرین','बहरीन','+973'],['US','United States','امریکہ','अमेरिका','+1'],['GB','United Kingdom','برطانیہ','यूनाइटेड किंगडम','+44'],['CA','Canada','کینیڈا','कनाडा','+1'],['AU','Australia','آسٹریلیا','ऑस्ट्रेलिया','+61'],['TR','Türkiye','ترکیہ','तुर्किये','+90'],['BD','Bangladesh','بنگلہ دیش','बांग्लादेश','+880'],['AF','Afghanistan','افغانستان','अफ़ग़ानिस्तान','+93'],['MY','Malaysia','ملائیشیا','मलेशिया','+60'],['ID','Indonesia','انڈونیشیا','इंडोनेशिया','+62'],['ZA','South Africa','جنوبی افریقہ','दक्षिण अफ्रीका','+27'],['DE','Germany','جرمنی','जर्मनी','+49'],['FR','France','فرانس','फ़्रांस','+33']
  ];
  Object.assign(translations, {
    "موبائل نمبر (اختیاری)": {en:"Mobile Number (Optional)",hi:"मोबाइल नंबर (वैकल्पिक)"},
    "ملک کا کوڈ منتخب کریں۔ نمبر نجی رہے گا اور عوامی پروفائل پر نہیں دکھے گا۔": {en:"Choose your country code. Your number stays private and is not shown on your public profile.",hi:"अपना देश कोड चुनें। आपका नंबर निजी रहेगा और सार्वजनिक प्रोफ़ाइल पर नहीं दिखेगा।"}
  });
  const getLang=()=>localStorage.getItem('rogoLanguage')||'ur';
  function translateText(text,lang){const key=text.trim();return translations[key]?.[lang]||text;}
  function applyLanguage(lang){
    if(!langs.includes(lang)) lang='ur';
    localStorage.setItem('rogoLanguage',lang);
    document.documentElement.lang=lang;
    document.documentElement.dir=lang==='ur'?'rtl':'ltr';
    document.body.classList.toggle('rogo-rtl',lang==='ur');
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    let node;while((node=walker.nextNode())){if(node.parentElement?.closest('script,style,textarea,[data-no-translate]'))continue;const original=node.__rogoOriginal??node.nodeValue;node.__rogoOriginal=original;node.nodeValue=translateText(original,lang);}
    document.querySelectorAll('[placeholder]').forEach(el=>{const original=el.dataset.rogoPlaceholder??el.getAttribute('placeholder');el.dataset.rogoPlaceholder=original;el.setAttribute('placeholder',translateText(original,lang));});
    document.querySelectorAll('[aria-label]').forEach(el=>{const original=el.dataset.rogoAria??el.getAttribute('aria-label');el.dataset.rogoAria=original;el.setAttribute('aria-label',translateText(original,lang));});
    document.querySelectorAll('[data-ur][data-en]').forEach(el=>{el.textContent=lang==='ur'?el.dataset.ur:lang==='en'?el.dataset.en:(el.dataset.hi||translateText(el.dataset.ur,lang));});
    document.querySelectorAll('.rogo-country-code option[data-en]').forEach(o=>{o.textContent=o.value+' '+(lang==='ur'?o.dataset.ur:lang==='hi'?o.dataset.hi:o.dataset.en);});
    const select=document.getElementById('rogoLanguageSelect');if(select)select.value=lang;
    const legacy=document.getElementById('languageToggle');if(legacy)legacy.textContent=lang==='ur'?'English':lang==='en'?'हिन्दी':'اردو';
  }
  function addSelector(){
    if(document.getElementById('rogoLanguageSelect'))return;
    const host=document.querySelector('.header-actions')||document.querySelector('header')||document.body;
    const select=document.createElement('select');select.id='rogoLanguageSelect';select.className='rogo-language-select';select.setAttribute('aria-label','Choose language');
    langs.forEach(lang=>{const option=document.createElement('option');option.value=lang;option.textContent=labels[lang];select.append(option);});
    select.addEventListener('change',()=>applyLanguage(select.value));
    host.append(select);
    if(document.getElementById('languageToggle'))document.getElementById('languageToggle').addEventListener('click',()=>{const current=getLang();applyLanguage(langs[(langs.indexOf(current)+1)%langs.length]);});
  }
  function setupCountryCodes(){
    document.querySelectorAll('input[type="tel"]:not([data-country-code-ready])').forEach(input=>{
      input.dataset.countryCodeReady='1';
      const wrap=document.createElement('div');wrap.className='rogo-phone-wrap';
      const select=document.createElement('select');select.className='rogo-country-code';select.setAttribute('aria-label','Country calling code');
      countries.forEach(([code,en,ur,hi,dial])=>{const o=document.createElement('option');o.value=dial;o.dataset.en=en;o.dataset.ur=ur;o.dataset.hi=hi;o.textContent=dial+' '+(getLang()==='ur'?ur:getLang()==='hi'?hi:en);if(code==='PK')o.selected=true;select.append(o);});
      input.parentNode.insertBefore(wrap,input);wrap.append(select,input);
      input.inputMode='tel';input.autocomplete='tel-national';
      input.addEventListener('blur',()=>{input.value=input.value.replace(/^0+/, '').replace(/[^٠-٩۰-۹\d]/g,'');});
      input.dataset.countrySelectId=select.id='rogoCountry_'+Math.random().toString(36).slice(2,8);
    });
  }
  addSelector();applyLanguage(getLang());setupCountryCodes();
  new MutationObserver(()=>{setupCountryCodes();}).observe(document.body,{childList:true,subtree:true});
})();