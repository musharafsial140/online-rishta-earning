(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const fallback = { lat: 30.163, lon: 72.684, label: 'Burewala, Pakistan' };
  const timeZone = (() => {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Karachi'; }
    catch (_) { return 'Asia/Karachi'; }
  })();
  let place = { ...fallback };
  let prayerData = null;
  let networkOffsetMs = 0;
  let networkTimeCheckedAt = 0;

  const labels = {
    ur: {
      mode: 'آپ کے مقام کا مقامی وقت', prayer: 'آج کے نماز کے اوقات',
      note: 'نماز کے اوقات منتخب مقام اور پاکستان کے حنفی طریقۂ حساب کے مطابق ہیں؛ مقامی مسجد کے اعلان سے چند منٹ فرق ہو سکتا ہے۔',
      location: 'میرا موجودہ مقام معلوم کریں', finding: 'آپ کا مقام معلوم کیا جا رہا ہے…',
      current: 'آپ کا موجودہ مقام', fallback: 'بورےوالا، پاکستان (متبادل مقام)',
      denied: 'مقام کی اجازت نہیں ملی؛ بورےوالا کے اوقات دکھائے جا رہے ہیں۔',
      unavailable: 'مقام معلوم نہیں ہو سکا؛ بورےوالا کے اوقات دکھائے جا رہے ہیں۔',
      noGeo: 'اس ڈیوائس میں مقام معلوم کرنے کی سہولت دستیاب نہیں؛ بورےوالا کے اوقات دکھائے جا رہے ہیں۔',
      loading: 'نماز کے اوقات لوڈ ہو رہے ہیں…',
      error: 'نماز کے اوقات دستیاب نہیں؛ انٹرنیٹ چیک کرکے دوبارہ کوشش کریں۔',
      names: { Fajr: 'فجر', Sunrise: 'طلوعِ آفتاب', Dhuhr: 'ظہر', Asr: 'عصر', Maghrib: 'مغرب', Isha: 'عشاء' },
      hijriMonths: ['محرم', 'صفر', 'ربیع الاول', 'ربیع الثانی', 'جمادی الاول', 'جمادی الثانی', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذوالقعدہ', 'ذوالحجہ']
    },
    en: {
      mode: 'LOCAL TIME AT YOUR LOCATION', prayer: "Today's prayer times",
      note: 'Calculated for the selected location using the Hanafi Asr setting. Local mosque announcements may differ by a few minutes.',
      location: 'Use my current location', finding: 'Finding your location…',
      current: 'Your current location', fallback: 'Burewala, Pakistan (fallback)',
      denied: 'Location permission was not granted; showing Burewala prayer times.',
      unavailable: 'Your location could not be determined; showing Burewala prayer times.',
      noGeo: 'Location is unavailable on this device; showing Burewala prayer times.',
      loading: 'Loading prayer times…',
      error: 'Prayer times are unavailable. Check your internet connection and try again.',
      names: { Fajr: 'Fajr', Sunrise: 'Sunrise', Dhuhr: 'Dhuhr', Asr: 'Asr', Maghrib: 'Maghrib', Isha: 'Isha' },
      hijriMonths: []
    },
    ar: {
      mode: 'التوقيت المحلي لموقعك', prayer: 'مواقيت الصلاة اليوم',
      note: 'تُحسب الأوقات للموقع المحدد مع إعداد العصر الحنفي، وقد تختلف دقائق عن إعلان المسجد المحلي.',
      location: 'استخدم موقعي الحالي', finding: 'جارٍ تحديد موقعك…',
      current: 'موقعك الحالي', fallback: 'بوريوالا، باكستان (موقع بديل)',
      denied: 'لم يتم السماح بالموقع؛ نعرض مواقيت بوريوالا.',
      unavailable: 'تعذر تحديد موقعك؛ نعرض مواقيت بوريوالا.',
      noGeo: 'خدمة الموقع غير متاحة؛ نعرض مواقيت بوريوالا.',
      loading: 'جارٍ تحميل مواقيت الصلاة…',
      error: 'مواقيت الصلاة غير متاحة. تحقق من الإنترنت وحاول مرة أخرى.',
      names: { Fajr: 'الفجر', Sunrise: 'الشروق', Dhuhr: 'الظهر', Asr: 'العصر', Maghrib: 'المغرب', Isha: 'العشاء' },
      hijriMonths: []
    }
  };

  const getLang = () => {
    const lang = document.documentElement.lang;
    return Object.prototype.hasOwnProperty.call(labels, lang) ? lang : 'ur';
  };
  const localeFor = lang => ({ ur: 'ur-PK', en: 'en-PK', ar: 'ar-SA' }[lang]);
  const setText = (id, value) => { const node = $(id); if (node) node.textContent = value; };
  const cleanTime = value => String(value || '').split(' ')[0];

  function hijriLabel(hijri, lang) {
    if (!hijri || !hijri.month) return '';
    if (lang === 'en') return hijri.day + ' ' + hijri.month.en + ' ' + hijri.year + ' AH';
    if (lang === 'ur') {
      const month = labels.ur.hijriMonths[(Number(hijri.month.number) || 1) - 1] || hijri.month.ar;
      return hijri.day + ' ' + month + ' ' + hijri.year + ' ہجری';
    }
    return hijri.day + ' ' + hijri.month.ar + ' ' + hijri.year + ' هـ';
  }

  function renderPrayer() {
    if (!prayerData || !$('rogoPrayerTimes')) return;
    const lang = getLang();
    const container = $('rogoPrayerTimes');
    container.replaceChildren();
    ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].forEach(key => {
      const item = document.createElement('div');
      item.className = 'rogo-prayer-item';
      const name = document.createElement('strong');
      name.textContent = labels[lang].names[key];
      const time = document.createElement('span');
      time.textContent = cleanTime(prayerData.timings[key]);
      item.append(name, time);
      container.append(item);
    });
    setText('rogoHijri', hijriLabel(prayerData.date && prayerData.date.hijri, lang));
  }

  document.querySelectorAll('.rogo-method-option').forEach(button => {
    button.addEventListener('click', () => {
      document.querySelectorAll('.rogo-method-option').forEach(option => option.setAttribute('aria-pressed', String(option === button)));
      const names = {
        'ahl-e-hadith': 'اہلِ حدیث', 'shia': 'شیعہ (اثنا عشری)',
        'sunni-barelvi': 'سنی بریلوی', 'deobandi': 'دیوبندی'
      };
      const selected = button.dataset.method;
      const aiForm = document.querySelector('[data-ai-app="prayer"]');
      if (aiForm) aiForm.dataset.aiSchool = selected;
      setText('rogoMethodStatus', 'منتخب طریقہ: ' + names[selected] + ' — سوالات کے جواب اسی فقہی انتخاب کو مدنظر رکھ کر دیے جائیں گے۔');
      if (selected === 'shia') {
        setText('rogoTimeNote', 'شیعہ اثنا عشری حساب منتخب ہے؛ مقامی مذہبی مرکز کے اعلان سے اوقات میں فرق ممکن ہے۔');
      } else if (selected === 'ahl-e-hadith') {
        setText('rogoTimeNote', 'اہلِ حدیث کے لیے شافعی عصر سیٹنگ استعمال کی گئی ہے؛ مقامی مسجد کے اعلان کو ترجیح دیں۔');
      } else {
        setText('rogoTimeNote', 'پاکستان کراچی حساب اور حنفی عصر سیٹنگ؛ مقامی مسجد کے اعلان سے چند منٹ فرق ہو سکتا ہے۔');
      }
      loadPrayer();
    });
  });

  function updateClock() {
    const lang = getLang();
    const locale = localeFor(lang);
    const now = new Date(Date.now() + networkOffsetMs);
    const clock = $('rogoClock');
    const date = $('rogoDate');
    if (clock) clock.textContent = new Intl.DateTimeFormat(locale, {
      timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: lang !== 'en'
    }).format(now);
    if (date) date.textContent = new Intl.DateTimeFormat(locale, {
      timeZone, weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    }).format(now);
    setText('clockModeLabel', labels[lang].mode);
    setText('prayerHeading', labels[lang].prayer);
    const selectedMethod = document.querySelector('.rogo-method-option[aria-pressed="true"]')?.dataset.method || 'sunni-barelvi';
    const methodNotes = {
      ur: { 'shia': 'شیعہ اثنا عشری حساب منتخب ہے؛ مقامی مذہبی مرکز کے اعلان سے اوقات میں فرق ممکن ہے۔', 'ahl-e-hadith': 'اہلِ حدیث کے لیے شافعی عصر سیٹنگ استعمال ہے؛ مقامی مسجد کے اعلان کو ترجیح دیں۔', 'sunni-barelvi': 'پاکستان کراچی حساب اور حنفی عصر سیٹنگ؛ مقامی مسجد کے اعلان سے چند منٹ فرق ہو سکتا ہے۔', 'deobandi': 'پاکستان کراچی حساب اور حنفی عصر سیٹنگ؛ مقامی مسجد کے اعلان سے چند منٹ فرق ہو سکتا ہے۔' },
      en: { 'shia': 'Shia Ithna-Ashari calculation selected; local religious centre timings may differ.', 'ahl-e-hadith': 'Shafi Asr setting selected for Ahl-e-Hadith; follow your local mosque timetable.', 'sunni-barelvi': labels.en.note, 'deobandi': labels.en.note },
      ar: { 'shia': 'تم اختيار حساب الشيعة الاثني عشرية؛ قد تختلف المواقيت المحلية.', 'ahl-e-hadith': 'تم اختيار إعداد العصر الشافعي؛ اتبع إعلان المسجد المحلي.', 'sunni-barelvi': labels.ar.note, 'deobandi': labels.ar.note }
    };
    setText('rogoTimeNote', methodNotes[lang][selectedMethod] || labels[lang].note);
    const locationButton = $('changePrayerLocation');
    if (locationButton) locationButton.textContent = labels[lang].location;
  const toggle = $('dateToggle');
    if (toggle) toggle.textContent = lang === 'ur' ? 'تاریخ اور نماز' : lang === 'ar' ? 'التاريخ والصلاة' : 'Date & Prayer';
    if (prayerData) renderPrayer();
  }

  async function loadPrayer() {
    const container = $('rogoPrayerTimes');
    if (!container) return;
    setText('rogoPrayerTimes', labels[getLang()].loading);
    try {
      const url = new URL('https://api.aladhan.com/v1/timings');
      url.search = new URLSearchParams({
        latitude: String(place.lat),
        longitude: String(place.lon),
        method: document.querySelector('.rogo-method-option[aria-pressed="true"]')?.dataset.method === 'shia' ? '0' : '1',
        school: ['ahl-e-hadith','shia'].includes(document.querySelector('.rogo-method-option[aria-pressed="true"]')?.dataset.method) ? '0' : '1',
        timezonestring: timeZone
      }).toString();
      const response = await fetch(url.toString(), { cache: 'no-store' });
      if (!response.ok) throw new Error('Prayer API request failed: ' + response.status);
      const json = await response.json();
      if (json.code !== 200 || !json.data || !json.data.timings) throw new Error('Prayer data unavailable');
      prayerData = json.data;
      renderPrayer();
    } catch (error) {
      console.warn('RoGo prayer times unavailable:', error);
      prayerData = null;
      setText('rogoPrayerTimes', labels[getLang()].error);
    }
  }

  function requestLocation() {
    const lang = getLang();
    if (!navigator.geolocation) {
      place = { ...fallback };
      setText('rogoLocation', labels[lang].noGeo);
      loadPrayer();
      return;
    }
    setText('rogoLocation', labels[lang].finding);
    navigator.geolocation.getCurrentPosition(async position => {
      place = {
        lat: position.coords.latitude,
        lon: position.coords.longitude,
        label: labels[getLang()].current
      };
      setText('rogoLocation', place.label);
      await loadPrayer();
    }, error => {
      place = { ...fallback };
      const message = error && error.code === 1 ? labels[getLang()].denied : labels[getLang()].unavailable;
      setText('rogoLocation', message);
      loadPrayer();
    }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 3600000 });
  }

  async function syncNetworkTime() {
    try {
      const response = await fetch(
        'https://worldtimeapi.org/api/timezone/' + encodeURIComponent(timeZone),
        { cache: 'no-store' }
      );
      if (!response.ok) throw new Error('Network time service returned ' + response.status);
      const data = await response.json();
      const timestamp = data.unixtime ? Number(data.unixtime) * 1000 : new Date(data.datetime).getTime();
      if (!Number.isFinite(timestamp)) throw new Error('Invalid network timestamp');
      networkOffsetMs = timestamp - Date.now();
      networkTimeCheckedAt = Date.now();
      updateClock();
    } catch (error) {
      // Device time remains the fallback; never block the clock or prayer display.
      console.info('RoGo network time check unavailable; using device clock.', error);
    }
  }

  const toggle = $('dateToggle');
  const panel = $('rogoTimeCard');
  if (toggle && panel) {
    toggle.addEventListener('click', () => {
      const opening = panel.hidden;
      panel.hidden = !opening;
      toggle.setAttribute('aria-expanded', String(opening));
      if (opening && !prayerData) loadPrayer();
    });
  }
  const locationButton = $('changePrayerLocation');
  if (locationButton) locationButton.addEventListener('click', requestLocation);

  // React to the app's Urdu/English language switch, including updates made by language.js.
  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(records => {
      if (records.some(record => record.attributeName === 'lang')) updateClock();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && Date.now() - networkTimeCheckedAt > 10 * 60 * 1000) syncNetworkTime();
  });
  window.addEventListener('online', () => { syncNetworkTime(); loadPrayer(); });

  updateClock();
  loadPrayer();
  syncNetworkTime();
  window.setInterval(updateClock, 1000);
  window.setInterval(syncNetworkTime, 15 * 60 * 1000);
})();