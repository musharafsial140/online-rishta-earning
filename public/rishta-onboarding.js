// RoGo Rishta first-run welcome and consent-based location helper.
(() => {
  const main = document.querySelector('main.wrap');
  if (!main || document.getElementById('rishtaWelcome')) return;
  const t = (ur, en) => localStorage.getItem('rogoLanguage') === 'en' ? en : ur;
  const style = document.createElement('style');
  style.textContent = `
    main.rogo-start-locked > :not(#rishtaWelcome) { display: none !important; }
    #rishtaWelcome { margin: 22px auto; max-width: 760px; text-align: center; padding: clamp(24px,5vw,44px); border: 1px solid #f0b8d4; border-radius: 22px; background: linear-gradient(145deg,#fff7fb,#fff 65%,#fdf0f7); box-shadow: 0 16px 42px rgba(122,35,83,.09); }
    #rishtaWelcome .welcome-mark { width: 68px; height: 68px; margin: 0 auto 14px; display:grid; place-items:center; border-radius:22px; background:#f8d7e8; color:#a32666; font-size:38px; }
    #rishtaWelcome h1 { margin: 8px 0 12px; }
    #rishtaWelcome p { line-height:1.8; }
    #rishtaWelcome .welcome-note { padding:12px 14px; border-radius:12px; background:#fff; border:1px solid #f3d9e6; font-size:.94rem; }
    #rishtaWelcome button { min-width:190px; margin-top:12px; }
    #rishtaWelcome .welcome-language { min-width:auto; margin:0 0 16px; padding:9px 16px; border:1px solid #dca8c4; border-radius:999px; background:#fff; color:#8b2459; }
    .rogo-location-action { margin: 8px 0 14px; }
  `;
  document.head.append(style);
  const welcome = document.createElement('section');
  welcome.id = 'rishtaWelcome';
  welcome.className = 'card';
  welcome.innerHTML = `
    <button id="rishtaWelcomeLanguage" class="welcome-language" type="button">English</button>
    <div class="welcome-mark" aria-hidden="true">♡</div>
    <div class="eyebrow">ROGO RISHTA</div>
    <h1 data-ur="رشتہ بھی، اعتماد بھی" data-en="Meaningful matches, with trust">رشتہ بھی، اعتماد بھی</h1>
    <p data-ur="RoGo Rishta میں خوش آمدید۔ شروع کرنے سے پہلے آپ چاہیں تو اپنی موجودہ لوکیشن کی اجازت دے سکتے ہیں، تاکہ ملک، صوبہ، ضلع اور شہر خود بھرنے میں مدد ملے۔" data-en="Welcome to RoGo Rishta. Before you begin, you can allow location access to help fill in your country, region, district and city.">RoGo Rishta میں خوش آمدید۔ شروع کرنے سے پہلے آپ چاہیں تو اپنی موجودہ لوکیشن کی اجازت دے سکتے ہیں، تاکہ ملک، صوبہ، ضلع اور شہر خود بھرنے میں مدد ملے۔</p>
    <p class="welcome-note" data-ur="لوکیشن کی اجازت آپ کی مرضی ہے۔ اجازت دینے پر براؤزر پوچھے گا؛ موبائل کی Location سروس خود آن نہیں کی جا سکتی۔ مقام کے نقاط OpenStreetMap کی سروس کو پتے میں تبدیل کرنے کے لیے بھیجے جائیں گے۔ آپ بعد میں شہر اور باقی معلومات خود تبدیل کر سکتے ہیں۔" data-en="Location access is optional. Your browser will ask for permission; a website cannot switch your phone's Location service on. Coordinates are sent to OpenStreetMap's service to look up the address. You can edit your city and other details at any time.">لوکیشن کی اجازت آپ کی مرضی ہے۔ اجازت دینے پر براؤزر پوچھے گا؛ موبائل کی Location سروس خود آن نہیں کی جا سکتی۔ آپ بعد میں شہر اور باقی معلومات خود تبدیل کر سکتے ہیں۔</p>
    <button id="rishtaGetStarted" type="button" data-ur="شروع کریں" data-en="Get Started">شروع کریں</button>
    <p id="rishtaWelcomeStatus" class="status-message" role="status" aria-live="polite"></p>
  `;
  main.prepend(welcome);
  main.classList.add('rogo-start-locked');

  // Populate the profile country selector from the shared international country/dial-code list.
  function flagEmoji(code) { return [...code].map(char => String.fromCodePoint(127397 + char.charCodeAt(0))).join(''); }
  function populateCountryOptions() {
    const select = document.getElementById('country');
    const source = window.ROGO_COUNTRY_CODES;
    if (!select || !Array.isArray(source) || !source.length) return;
    const selected = select.value || 'Pakistan';
    const countries = new Map();
    for (const item of source) {
      if (!item || typeof item.name !== 'string' || typeof item.iso !== 'string' || !Array.isArray(item.codes)) continue;
      const key = item.iso.toUpperCase();
      if (!countries.has(key)) countries.set(key, { name: item.name, iso: key, codes: new Set() });
      for (const code of item.codes) {
        if (typeof code === 'string' && /^\+\d{1,4}$/.test(code)) countries.get(key).codes.add(code);
      }
    }
    const options = [...countries.values()].sort((a, b) => a.name.localeCompare(b.name));
    const fragment = document.createDocumentFragment();
    for (const country of options) {
      const option = document.createElement('option');
      option.value = country.name;
      option.textContent = flagEmoji(country.iso) + ' ' + country.name;
      option.dataset.iso = country.iso;
      fragment.append(option);
    }
    select.replaceChildren(fragment);
    select.value = options.some(country => country.name === selected) ? selected : 'Pakistan';
    if (!select.value && options.length) select.selectedIndex = 0;
    const search = document.getElementById('countrySearch');
    const flag = document.getElementById('countryFlag');
    const updateFlag = () => { const option = select.selectedOptions[0]; if (flag) flag.textContent = option && option.dataset.iso ? flagEmoji(option.dataset.iso) : '🌍'; };
    const filterCountries = () => {
      const term = (search && search.value || '').trim().toLocaleLowerCase();
      const selectedValue = select.value;
      const filtered = options.filter(country => !term || country.name.toLocaleLowerCase().includes(term) || country.iso.toLowerCase() === term);
      const fragment = document.createDocumentFragment();
      filtered.forEach(country => { const option = document.createElement('option'); option.value = country.name; option.textContent = flagEmoji(country.iso) + ' ' + country.name; option.dataset.iso = country.iso; fragment.append(option); });
      select.replaceChildren(fragment);
      if (filtered.some(country => country.name === selectedValue)) select.value = selectedValue;
      else if (filtered.some(country => country.name === 'Pakistan')) select.value = 'Pakistan';
      updateFlag();
    };
    if (search && !search.dataset.countrySearchReady) { search.addEventListener('input', filterCountries); search.dataset.countrySearchReady = 'true'; }
    select.addEventListener('change', updateFlag);
    updateFlag();
  }
  populateCountryOptions();

  const manuallyEditedLocationFields = new Set();
  let applyingAddress = false;
  for (const id of ['country', 'province', 'district', 'city', 'adda', 'chak']) {
    const field = document.getElementById(id);
    if (!field) continue;
    for (const eventName of ['input', 'change']) {
      field.addEventListener(eventName, () => {
        if (!applyingAddress) manuallyEditedLocationFields.add(id);
      });
    }
  }

  function applyAddress(address) {
    if (!address) return;
    const setIfBlank = (id, value) => {
      const field = document.getElementById(id);
      if (field && !manuallyEditedLocationFields.has(id) &&
          (!field.value.trim() || (id === 'country' && field.value === 'Pakistan')) && value) {
        field.value = value;
        applyingAddress = true;
        try {
          field.dispatchEvent(new Event('change', { bubbles: true }));
        } finally {
          applyingAddress = false;
        }
      }
    };
    setIfBlank('country', address.country);
    setIfBlank('province', address.state || address.region);
    setIfBlank('district', address.county || address.state_district || address.city_district);
    setIfBlank('city', address.city || address.town || address.municipality || address.village || address.hamlet);
    setIfBlank('adda', address.suburb || address.neighbourhood || address.quarter);
    setIfBlank('chak', address.village || address.hamlet || address.locality);
  }
  function reverseGeocode(position) {
    const { latitude, longitude } = position.coords;
    const url = new URL('https://nominatim.openstreetmap.org/reverse');
    url.search = new URLSearchParams({ format: 'jsonv2', lat: String(latitude), lon: String(longitude), zoom: '10', addressdetails: '1', 'accept-language': 'en' }).toString();
    return fetch(url, { headers: { Accept: 'application/json' } }).then(response => {
      if (!response.ok) throw new Error('Location lookup unavailable');
      return response.json();
    }).then(data => data.address || {});
  }
  function getLocation() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) return reject(new Error('Geolocation is not supported'));
      navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 });
    });
  }
  async function locate(statusElement) {
    statusElement.textContent = t('لوکیشن حاصل کی جا رہی ہے…', 'Getting your location…');
    try {
      const position = await getLocation();
      const address = await reverseGeocode(position);
      sessionStorage.setItem('rogoRishtaSuggestedLocation', JSON.stringify(address));
      applyAddress(address);
      statusElement.textContent = t('لوکیشن مل گئی۔ شہر اور باقی معلومات آپ تبدیل کر سکتے ہیں۔', 'Location found. You can edit your city and other details.');
      return true;
    } catch (error) {
      const denied = error?.code === 1;
      statusElement.textContent = denied
        ? t('لوکیشن کی اجازت نہیں ملی۔ آپ دستی طور پر شہر اور علاقہ درج کر سکتے ہیں۔', 'Location permission was not granted. You can enter your city and region manually.')
        : t('لوکیشن دستیاب نہیں۔ آپ معلومات خود درج کر سکتے ہیں۔', 'Location is unavailable. You can enter your details manually.');
      return false;
    }
  }
  const start = document.getElementById('rishtaGetStarted');
  start.addEventListener('click', () => {
    // Never hold the whole app behind a slow permission prompt or map lookup.
    main.classList.remove('rogo-start-locked');
    welcome.hidden = true;
    void locate(document.getElementById('rishtaWelcomeStatus'));
  });
  const languageButton = document.getElementById('rishtaWelcomeLanguage');
  const applyWelcomeLanguage = (lang) => {
    localStorage.setItem('rogoLanguage', lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
    const selector = document.getElementById('rogoLanguageSelect');
    if (selector && selector.value !== lang) {
      selector.value = lang;
      selector.dispatchEvent(new Event('change', { bubbles: true }));
    }
    welcome.querySelectorAll('[data-ur][data-en]').forEach(el => { el.textContent = el.dataset[lang]; });
    languageButton.textContent = lang === 'ur' ? 'English' : 'اردو';
  };
  languageButton.addEventListener('click', () => applyWelcomeLanguage(
    localStorage.getItem('rogoLanguage') === 'en' ? 'ur' : 'en'
  ));

  const profilePanel = document.getElementById('profilePanel');
  const applySaved = () => {
    try {
      const address = JSON.parse(sessionStorage.getItem('rogoRishtaSuggestedLocation') || 'null');
      applyAddress(address);
    } catch (_) {}
  };
  if (profilePanel) new MutationObserver(applySaved).observe(profilePanel, { attributes: true, attributeFilter: ['hidden'] });
  applySaved();

  const city = document.getElementById('city');
  if (city?.parentElement && !document.getElementById('rishtaUseLocation')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'rishtaUseLocation';
    button.className = 'button-outline rogo-location-action';
    button.textContent = t('میری موجودہ لوکیشن استعمال کریں', 'Use My Current Location');
    const status = document.createElement('p');
    status.id = 'rishtaLocationStatus';
    status.className = 'status-message';
    status.setAttribute('role', 'status');
    city.parentElement.append(button, status);
    button.addEventListener('click', async () => {
      button.disabled = true;
      await locate(status);
      button.disabled = false;
    });
  }
  // Keep the welcome screen and its labels in the selected app language.
  const languageObserver = new MutationObserver(() => {
    const lang = localStorage.getItem('rogoLanguage') === 'en' ? 'en' : 'ur';
    welcome.querySelectorAll('[data-ur][data-en]').forEach(el => { el.textContent = el.dataset[lang]; });
    const locationButton = document.getElementById('rishtaUseLocation');
    if (locationButton) locationButton.textContent = t('میری موجودہ لوکیشن استعمال کریں', 'Use My Current Location');
  });
  languageObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  
  const lang = localStorage.getItem('rogoLanguage') === 'en' ? 'en' : 'ur';
  welcome.querySelectorAll('[data-ur][data-en]').forEach(el => { el.textContent = el.dataset[lang]; });
  languageButton.textContent = lang === 'ur' ? 'English' : 'اردو';
})();
