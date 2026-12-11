(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Karachi';
  const fallback = {lat:30.163, lon:72.684, label:'Burewala, Pakistan'};
  let place = {...fallback};
  let language = document.documentElement.lang || 'ur';
  let prayerData = null;\n  let networkOffsetMs = 0;
  const labels = {
    ur:{mode:'مقامی وقت — پاکستان',prayer:'آج کے نماز کے اوقات',note:'اوقات منتخب مقام کے حساب سے ہیں؛ مقامی مسجد کے اعلان سے چند منٹ فرق ہو سکتا ہے۔',location:'مقام تبدیل کریں',loading:'نماز کے اوقات لوڈ ہو رہے ہیں…',error:'نماز کے اوقات دستیاب نہیں؛ انٹرنیٹ چیک کرکے دوبارہ کوشش کریں۔',names:{Fajr:'فجر',Sunrise:'طلوعِ آفتاب',Dhuhr:'ظہر',Asr:'عصر',Maghrib:'مغرب',Isha:'عشاء'}},
    en:{mode:'LOCAL TIME — PAKISTAN',prayer:"Today's prayer times",note:'Times are calculated for the selected location and may differ slightly from your local mosque.',location:'Change location',loading:'Loading prayer times…',error:'Prayer times are unavailable. Check your internet and try again.',names:{Fajr:'Fajr',Sunrise:'Sunrise',Dhuhr:'Dhuhr',Asr:'Asr',Maghrib:'Maghrib',Isha:'Isha'}},
    ar:{mode:'التوقيت المحلي — باكستان',prayer:'مواقيت الصلاة اليوم',note:'الأوقات محسوبة للموقع المحدد وقد تختلف دقائق عن إعلان المسجد المحلي.',location:'تغيير الموقع',loading:'جارٍ تحميل مواقيت الصلاة…',error:'مواقيت الصلاة غير متاحة. تحقق من الإنترنت وحاول مرة أخرى.',names:{Fajr:'الفجر',Sunrise:'الشروق',Dhuhr:'الظهر',Asr:'العصر',Maghrib:'المغرب',Isha:'العشاء'}}
  };
  const getLang = () => ['ur','en','ar'].includes(document.documentElement.lang) ? document.documentElement.lang : 'ur';
  function updateClock(){
    const dateButton=$('dateToggle');
    if(dateButton) dateButton.textContent=getLang()==='ur'?'تاریخ':getLang()==='en'?'Date':'التاريخ';
    language=getLang();
    const now=new Date(Date.now()+networkOffsetMs);
    const locale=language==='ur'?'ur-PK':language==='ar'?'ar-SA':'en-PK';
    $('rogoClock').textContent=new Intl.DateTimeFormat(locale,{timeZone,hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:language!=='en'}).format(now);
    $('rogoDate').textContent=new Intl.DateTimeFormat(locale,{timeZone,weekday:'long',year:'numeric',month:'long',day:'numeric'}).format(now);
    $('clockModeLabel').textContent=labels[language].mode;
    $('prayerHeading').textContent=labels[language].prayer;
    $('rogoTimeNote').textContent=labels[language].note;
    $('changePrayerLocation').textContent=labels[language].location;
    if(prayerData) renderPrayer();
  }
  function cleanTime(value){return String(value||'').split(' ')[0]}
  function renderPrayer(){
    const lang=getLang(), data=prayerData;
    $('rogoPrayerTimes').replaceChildren();
    ['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'].forEach(key=>{
      const item=document.createElement('div');item.className='rogo-prayer-item';
      const name=document.createElement('strong');name.textContent=labels[lang].names[key];
      const time=document.createElement('span');time.textContent=cleanTime(data.timings[key]);
      item.append(name,time);$('rogoPrayerTimes').append(item);
    });
    const hijri=data.date?.hijri;
    $('rogoHijri').textContent=hijri ? (lang==='en'
      ? hijri.day+' '+hijri.month.en+' '+hijri.year+' AH'
      : hijri.day+' '+(lang==='ar'?hijri.month.ar:hijri.month.ar)+' '+hijri.year+' هـ') : '';
  }
  async function loadPrayer(){
    $('rogoPrayerTimes').textContent=labels[getLang()].loading;
    try{
      const url='https://api.aladhan.com/v1/timings?latitude='+encodeURIComponent(place.lat)+'&longitude='+encodeURIComponent(place.lon)+'&method=1&timezonestring='+encodeURIComponent(timeZone);
      const response=await fetch(url,{cache:'no-store'});
      if(!response.ok) throw new Error('Prayer API request failed');
      const json=await response.json();
      if(json.code!==200||!json.data?.timings) throw new Error('Prayer data unavailable');
      prayerData=json.data;renderPrayer();
    }catch(error){console.warn('RoGo prayer times unavailable:',error);$('rogoPrayerTimes').textContent=labels[getLang()].error}
  }
  $('changePrayerLocation').addEventListener('click',()=>{
    if(!navigator.geolocation){$('rogoLocation').textContent=language==='en'?'Location access is unavailable':'مقام معلوم کرنے کی سہولت دستیاب نہیں';return}
    $('rogoLocation').textContent=language==='en'?'Finding your location…':language==='ar'?'جارٍ تحديد موقعك…':'آپ کا مقام معلوم کیا جا رہا ہے…';
    navigator.geolocation.getCurrentPosition(async pos=>{
      place={lat:pos.coords.latitude,lon:pos.coords.longitude,label:language==='en'?'Your current location':language==='ar'?'موقعك الحالي':'آپ کا موجودہ مقام'};
      $('rogoLocation').textContent=place.label;await loadPrayer();
    },()=>{$('rogoLocation').textContent=language==='en'?'Using Burewala, Pakistan':'بورےوالا، پاکستان';place={...fallback};loadPrayer()},{enableHighAccuracy:false,timeout:10000,maximumAge:3600000});
  });
  // Network time is checked periodically; the device clock remains the fallback.
  async function syncNetworkTime(){
    try{
      const response=await fetch('https://worldtimeapi.org/api/timezone/'+encodeURIComponent(timeZone)+'',{cache:'no-store'});
      if(!response.ok) return;
      const data=await response.json();
      if(data.datetime){const networkDate=new Date(data.datetime);if(!Number.isNaN(networkDate.getTime())){networkOffsetMs=networkDate.getTime()-Date.now();updateClock()}}
    }catch(error){console.info('RoGo network time check unavailable; using device clock.',error)}
  }
  $('dateToggle').addEventListener('click',()=>{
    const panel=$('rogoTimeCard');
    const opening=panel.hidden;
    panel.hidden=!opening;
    $('dateToggle').setAttribute('aria-expanded',String(opening));
    if(opening){updateClock();if(!prayerData)loadPrayer()}
  });
  updateClock();loadPrayer();syncNetworkTime();
  setInterval(updateClock,1000);setInterval(syncNetworkTime,15*60*1000);
  const languageButton=$('languageToggle');
  languageButton?.addEventListener('click',()=>setTimeout(()=>{updateClock();renderPrayer()},0));
})();