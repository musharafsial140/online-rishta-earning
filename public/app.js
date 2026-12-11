import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import { getFirestore, doc, setDoc, addDoc, collection, serverTimestamp, getDoc, updateDoc, onSnapshot, query, where, deleteDoc } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';
import { firebaseConfig, firebaseVapidKey } from './firebase-config.js';
import { getMessaging, getToken, isSupported, onMessage } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-messaging.js';
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL, deleteObject } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-storage.js';
import { getCountries, getCountryCallingCode } from 'https://cdn.jsdelivr.net/npm/libphonenumber-js@1.11.20/+esm';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);
const $ = id => document.getElementById(id);

let user = null;
const submittingProfileUids = new Set();
let reporting = false;
let stopNotifications = null;
let foregroundMessagingAttached = false;
let myProfilePanelReady = false;
let editingPendingProfile = false;
let resolveAuthReady;
const authReady = new Promise(resolve => { resolveAuthReady = resolve; });

const say = (id, message) => {
  $(id).textContent = message;
};

function friendlyAuthError(error) {
  const messages = {
    'auth/email-already-in-use': 'اس ای میل کا اکاؤنٹ پہلے سے موجود ہے۔ لاگ اِن کریں۔',
    'auth/invalid-email': 'درست ای میل ایڈریس درج کریں۔',
    'auth/weak-password': 'پاس ورڈ کم از کم 6 حروف کا ہونا چاہیے۔',
    'auth/invalid-credential': 'ای میل یا پاس ورڈ درست نہیں۔',
    'auth/user-not-found': 'اس ای میل کا اکاؤنٹ نہیں ملا۔',
    'auth/wrong-password': 'پاس ورڈ درست نہیں۔',
    'auth/too-many-requests': 'کوششیں زیادہ ہو گئی ہیں۔ کچھ دیر بعد دوبارہ کوشش کریں۔',
    'auth/network-request-failed': 'انٹرنیٹ کنکشن چیک کرکے دوبارہ کوشش کریں۔',
    'auth/unauthorized-domain': 'یہ ویب سائٹ Firebase Authentication میں منظور شدہ نہیں۔'
  };
  return messages[error?.code] || 'عمل مکمل نہیں ہو سکا۔ ای میل، پاس ورڈ اور انٹرنیٹ چیک کرکے دوبارہ کوشش کریں۔';
}

function validateAccountFields() {
  const emailField = $('email');
  const passwordField = $('password');
  emailField.value = emailField.value.trim();
  if (!emailField.checkValidity()) {
    emailField.reportValidity();
    emailField.focus();
    return false;
  }
  if (!passwordField.value || passwordField.value.length < 6 || passwordField.value.length > 15) {
    say('authMsg', 'پاس ورڈ 6 سے 15 حروف کے درمیان ہونا چاہیے۔');
    passwordField.focus();
    return false;
  }
  return true;
}

$('signup').onclick = async () => {
  $('password').setAttribute('autocomplete', 'new-password');
  if (!validateAccountFields()) return;
  const phoneDigits = ($('phoneNumber')?.value || '').replace(/\D/g, '');
  const signupPhoneField = $('phoneNumber');
  const signupDialCode = $('phoneCountryCode')?.selectedOptions[0]?.dataset.dialCode || '+92';
  const normalizedPhone = phoneDigits.replace(/^0+/, '');
  const fullE164 = phoneDigits ? signupDialCode + normalizedPhone : '';
  if (phoneDigits && !/^\+[1-9][0-9]{6,14}$/.test(fullE164)) {
    say('authMsg', 'موبائل نمبر اور ملک کا کوڈ درست درج کریں۔');
    $('phoneNumber').focus();
    return;
  }
  if (phoneDigits && signupDialCode === '+92' && !selectedPhoneNetwork) {
    say('authMsg', 'پاکستانی موبائل نمبر کے لیے اپنی SIM کمپنی منتخب کریں۔');
    phoneNetworkPicker?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  const button = $('signup');
  button.disabled = true;
  try {
    const credential = await createUserWithEmailAndPassword(
      auth,
      $('email').value,
      $('password').value
    );
    const phoneField = $('phoneNumber');
    const phoneDigits = (phoneField?.value || '').replace(/\D/g, '');
    if (phoneDigits) {
      const dialCode = $('phoneCountryCode')?.selectedOptions[0]?.dataset.dialCode || '+92';
      await setDoc(doc(db, 'userPrivate', credential.user.uid), {
        phoneE164: fullE164,
        phoneCountryCode: dialCode,
        phoneNetwork: dialCode === '+92' ? selectedPhoneNetwork : 'Other',
        updatedAt: serverTimestamp()
      }, { merge: true });
    }
    const inviterUid = new URLSearchParams(location.search).get('ref') || '';
    if (inviterUid && inviterUid !== credential.user.uid && inviterUid.length <= 128) {
      try {
        await setDoc(doc(db, 'referrals', credential.user.uid), {
          uid: credential.user.uid,
          inviterUid,
          status: 'joined',
          joinedAt: serverTimestamp()
        });
      } catch (referralError) {
        console.warn('Referral attribution was not saved:', referralError);
      }
    }
    say('authMsg', 'اکاؤنٹ بن گیا ہے۔ RoGo میں خوش آمدید!');
  } catch (error) {
    console.warn('RoGo signup failed:', error);
    say('authMsg', friendlyAuthError(error));
  } finally {
    button.disabled = !!user;
  }
};

$('login').onclick = async () => {
  $('password').setAttribute('autocomplete', 'current-password');
  if (!validateAccountFields()) return;
  const button = $('login');
  button.disabled = true;
  try {
    await signInWithEmailAndPassword(
      auth,
      $('email').value,
      $('password').value
    );
    say('authMsg', 'آپ کامیابی سے لاگ اِن ہو گئے ہیں۔');
  } catch (error) {
    console.warn('RoGo login failed:', error);
    say('authMsg', friendlyAuthError(error));
  } finally {
    button.disabled = !!user;
  }
};

$('logout').onclick = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.warn('RoGo logout failed:', error);
    say('authMsg', 'لاگ آؤٹ نہیں ہو سکا۔ دوبارہ کوشش کریں۔');
  }
};


function countryFlagEmoji(country) {
  return [...country.toUpperCase()].map(char => String.fromCodePoint(127397 + char.charCodeAt(0))).join('');
}

function populateRoGoCountryCodes() {
  const select = $('phoneCountryCode');
  if (!select) return;
  try {
    const names = new Intl.DisplayNames(['ur'], { type: 'region' });
    const options = getCountries().map(country => ({
      country,
      dial: getCountryCallingCode(country),
      name: names.of(country) || country
    })).sort((a, b) => a.name.localeCompare(b.name, 'ur'));
    const fragment = document.createDocumentFragment();
    for (const item of options) {
      const option = document.createElement('option');
      option.value = item.country;
      option.textContent = item.name + ' (+' + item.dial + ')';
      option.dataset.dialCode = '+' + item.dial;
      option.dataset.country = item.country;
      option.dataset.name = item.name;
      option.dataset.flag = countryFlagEmoji(item.country);
      if (item.country === 'PK') option.selected = true;
      fragment.append(option);
    }
    select.replaceChildren(fragment);
    initializeRoGoCountryPicker(select);
  } catch (error) {
    console.warn('Country calling codes could not be loaded:', error);
  }
}

function initializeRoGoCountryPicker(select) {
  const trigger = $('phoneCountryTrigger');
  const menu = $('phoneCountryMenu');
  const search = $('phoneCountrySearch');
  const list = $('phoneCountryOptions');
  const flag = $('phoneCountryFlag');
  const dial = $('phoneCountryDial');
  if (!trigger || !menu || !search || !list || !flag || !dial) return;

  const currentOption = () => select.selectedOptions[0];
  const updateCurrent = () => {
    const option = currentOption();
    if (!option) return;
    flag.textContent = option.dataset.flag || '🌐';
    dial.textContent = option.dataset.dialCode || '+92';
    trigger.setAttribute('aria-label', (option.dataset.name || option.textContent) + ' ' + (option.dataset.dialCode || '+92'));
    list.querySelectorAll('[data-country]').forEach(button => {
      button.setAttribute('aria-selected', String(button.dataset.country === option.dataset.country));
    });
  };
  const closeMenu = () => {
    menu.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
  };
  const renderOptions = (query = '') => {
    const needle = query.trim().toLocaleLowerCase();
    const fragment = document.createDocumentFragment();
    [...select.options].forEach(option => {
      const countryName = option.dataset.name || option.textContent;
      const countryCode = option.dataset.country || '';
      const flagEmoji = option.dataset.flag || '🌐';
      if (needle && !countryName.toLocaleLowerCase().includes(needle) && !(option.dataset.dialCode || '').includes(needle) && !countryCode.toLowerCase().includes(needle)) return;
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'rogo-country-option';
      item.dataset.country = countryCode;
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', String(option === currentOption()));
      const flagWrap = document.createElement('span');
      flagWrap.className = 'rogo-country-option-identity';
      const flagNode = document.createElement('span');
      flagNode.className = 'rogo-country-option-flag';
      flagNode.textContent = flagEmoji;
      const nameNode = document.createElement('small');
      nameNode.className = 'rogo-country-option-name';
      nameNode.textContent = countryName;
      flagWrap.append(flagNode, nameNode);
      const codeNode = document.createElement('strong');
      codeNode.className = 'rogo-country-option-code';
      codeNode.textContent = option.dataset.dialCode || '+92';
      item.append(flagWrap, codeNode);
      item.addEventListener('click', () => {
        select.value = option.value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        updateCurrent();
        closeMenu();
        search.value = '';
        trigger.focus();
      });
      fragment.append(item);
    });
    list.replaceChildren(fragment);
    if (!list.childNodes.length) {
      const empty = document.createElement('p');
      empty.className = 'rogo-country-empty';
      empty.textContent = 'ملک نہیں ملا';
      list.append(empty);
    }
  };
  renderOptions();
  updateCurrent();
  trigger.addEventListener('click', () => {
    const opening = menu.hidden;
    menu.hidden = !opening;
    trigger.setAttribute('aria-expanded', String(opening));
    if (opening) { search.value = ''; renderOptions(); search.focus(); }
  });
  search.addEventListener('input', () => renderOptions(search.value));
  search.addEventListener('keydown', event => {
    if (event.key === 'Escape') { closeMenu(); trigger.focus(); }
  });
  document.addEventListener('click', event => {
    if (!menu.hidden && !event.target.closest('.rogo-country-picker')) closeMenu();
  });
  select.addEventListener('change', updateCurrent);
}
populateRoGoCountryCodes();

let selectedPhoneNetwork = '';
const phoneNetworkPicker = $('phoneNetworkPicker');
const phoneNetworkSelect = $('phoneNetworkSelect');
function selectPhoneNetwork(network) {
  selectedPhoneNetwork = network || '';
  if (phoneNetworkSelect) phoneNetworkSelect.value = selectedPhoneNetwork;
}
phoneNetworkSelect?.addEventListener('change', () => selectPhoneNetwork(phoneNetworkSelect.value));
$('phoneCountryCode')?.addEventListener('change', () => {
  const isPakistan = $('phoneCountryCode').selectedOptions[0]?.dataset.dialCode === '+92';
  if (phoneNetworkPicker) phoneNetworkPicker.hidden = !isPakistan;
  if (!isPakistan) selectPhoneNetwork('');
});
if (phoneNetworkPicker) phoneNetworkPicker.hidden = $('phoneCountryCode')?.selectedOptions[0]?.dataset.dialCode !== '+92';

const passwordToggle = $('togglePassword');
passwordToggle?.addEventListener('click', () => {
  const field = $('password');
  const showing = field.type === 'password';
  field.type = showing ? 'text' : 'password';
  passwordToggle.setAttribute('aria-label', showing ? 'پاس ورڈ چھپائیں' : 'پاس ورڈ دکھائیں');
  passwordToggle.setAttribute('aria-pressed', String(showing));
  passwordToggle.innerHTML = showing
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8"/><path d="M9.9 5.2A10.8 10.8 0 0112 5c6.4 0 10 7 10 7a15 15 0 01-3.1 3.8M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7a10 10 0 004-.8"/></svg>';
});
$('resetPassword')?.addEventListener('click', async () => {
  const email = $('email').value.trim();
  if (!email) { say('authMsg', 'پاس ورڈ ری سیٹ کرنے کے لیے پہلے اپنی ای میل درج کریں۔'); $('email').focus(); return; }
  const button = $('resetPassword');
  button.disabled = true;
  try {
    await sendPasswordResetEmail(auth, email);
    say('authMsg', 'اگر یہ ای میل اکاؤنٹ کے ساتھ رجسٹرڈ ہے تو پاس ورڈ ری سیٹ کرنے کا لنک بھیج دیا گیا ہے۔ اپنا Inbox اور Spam فولڈر چیک کریں۔');
  } catch (error) {
    console.warn('RoGo password reset request failed:', error);
    say('authMsg', friendlyAuthError(error));
  } finally { button.disabled = false; }
});


// Cascading Pakistan location selectors; unlisted towns remain typeable in the city field.
const districtsByProvince={
'پنجاب':['اٹک','بہاولنگر','بہاولپور','بھکر','چکوال','چنیوٹ','ڈی جی خان','فیصل آباد','گوجرانوالہ','گجرات','حافظ آباد','جھنگ','جہلم','قصور','خانیوال','خوشاب','لاہور','لیہ','لودھراں','منڈی بہاؤالدین','میانوالی','ملتان','مظفرگڑھ','مری','ننکانہ صاحب','ناروال','اوکاڑہ','پاکپتن','رحیم یار خان','راجن پور','راولپنڈی','ساہیوال','سرگودھا','شیخوپورہ','سیالکوٹ','ٹوبہ ٹیک سنگھ','وہاڑی'],
'سندھ':['بدین','دادو','گھوٹکی','حیدرآباد','جیکب آباد','جامشورو','کراچی','کشمور','خیرپور','کورنگی','لاڑکانہ','ملیر','میرپورخاص','نوشہرو فیروز','سانگھڑ','شکارپور','سکھر','تھرپارکر','ٹھٹھہ','عمرکوٹ','ٹنڈو الہ یار','ٹنڈو محمد خان','شہید بینظیر آباد','سجاول'],
'خیبر پختونخوا':['ایبٹ آباد','باجوڑ','بنوں','بٹگرام','بونیر','چارسدہ','ڈی آئی خان','ہنگو','ہری پور','کرک','کوہاٹ','کولئی پالس','لکی مروت','لوئر دیر','مالاکنڈ','مانسہرہ','مردان','مہمند','نوشہرہ','اورکزئی','پشاور','شانگلہ','صوابی','سوات','ٹانک','تورغر','اپر دیر','اپر کوہستان','لوئر کوہستان'],
'بلوچستان':['آواران','بارکھان','چاغی','چمن','ڈیرہ بگٹی','گوادر','ہرنائی','حب','جعفرآباد','جھل مگسی','کچھی','قلات','کیچ','خاران','خضدار','کوہلو','لسبیلہ','لورالائی','مستونگ','موسیٰ خیل','نصیرآباد','نوشکی','پنجگور','قلعہ عبداللہ','قلعہ سیف اللہ','کوئٹہ','شیرانی','سبی','صحبت پور','سوراب','واشک','زیارت'],
'اسلام آباد':['اسلام آباد'],
'گلگت بلتستان':['گلگت','اسکردو','ہنزہ','نگر','غذر','گھانچے','شگر','کھرمنگ','دیامر','استور'],
'آزاد کشمیر':['مظفرآباد','میرپور','کوٹلی','باغ','بھمبر','نیلم','حویلی','پونچھ','سدھنوتی']};
const citiesByDistrict={'وہاڑی':['وہاڑی','میلسی','بورےوالا'],'لاہور':['لاہور','رائیونڈ','کاہنہ','شاہدرہ'],'ملتان':['ملتان','شجاع آباد','جلالپور پیر والا'],'ساہیوال':['ساہیوال','چیچہ وطنی'],'پاکپتن':['پاکپتن','عارف والا'],'خانیوال':['خانیوال','میاں چنوں','کبیر والا','جہانیاں'],'فیصل آباد':['فیصل آباد','جڑانوالہ','سمندری','تاندلیانوالہ'],'گوجرانوالہ':['گوجرانوالہ','وزیرآباد','نوشہرہ ورکاں'],'سیالکوٹ':['سیالکوٹ','ڈسکہ','پسرور'],'بہاولپور':['بہاولپور','احمدپور شرقیہ','حاصل پور'],'رحیم یار خان':['رحیم یار خان','صادق آباد','خانپور','لیاقت پور'],'کراچی':['کراچی'],'حیدرآباد':['حیدرآباد','قاسم آباد'],'پشاور':['پشاور'],'مردان':['مردان'],'کوئٹہ':['کوئٹہ'],'راولپنڈی':['راولپنڈی','ٹیکسلا','گوجر خان'],'سرگودھا':['سرگودھا','بھلوال','شاہ پور'],'اوکاڑہ':['اوکاڑہ','دیپالپور','رینالہ خورد'],'قصور':['قصور','پتوکی','چونیاں']};
function refreshProfileDistricts(selected='') {
  const province=$('province')?.value||''; const district=$('district'); if(!district)return;
  const options=districtsByProvince[province]||[];
  district.replaceChildren(new Option('ضلع منتخب کریں',''),...options.map(x=>new Option(x,x)));
  district.disabled=!province; if(selected&&options.includes(selected))district.value=selected;
  refreshProfileCities();
}
function refreshProfileCities(selected='') {
  const district=$('district')?.value||'', list=$('cityOptions'), city=$('city'); if(!list||!city)return;
  const options=citiesByDistrict[district]||[];
  list.replaceChildren(...options.map(x=>new Option(x,x)));
  if(selected)city.value=selected;
}
$('province')?.addEventListener('change',()=>{refreshProfileDistricts();$('city').value='';});
$('district')?.addEventListener('change',()=>{refreshProfileCities();$('city').value='';});

function ensureMyProfilePanel() {
  if (myProfilePanelReady) return;
  const profileSection = $('profile');
  if (!profileSection) return;
  const panel = document.createElement('section');
  panel.className = 'card';
  panel.id = 'myProfilePanel';
  panel.hidden = true;
  panel.innerHTML = '<div class="section-heading"><div><span class="eyebrow">MY ROGO PROFILE</span><h2>میرا پروفائل</h2><p id="myProfileStatus" class="status-message"></p></div></div><article class="my-profile-card"><img id="myProfilePhoto" class="my-profile-photo" alt="پروفائل تصویر" hidden><div class="my-profile-copy"><h3 id="myProfileName"></h3><p id="myProfileMeta"></p><p id="myProfileAbout"></p></div></article><div class="actions"><button type="button" id="toggleBlueTickPanel" aria-expanded="false">RoGo Blue Tick — ایپ کے اندر درخواست دیں</button></div><section id="blueTickInlinePanel" class="card" hidden><h3>RoGo Blue Tick</h3><p>اپنا پیکج منتخب کریں یا مونیٹائزڈ کریئیٹر کے طور پر مفت درخواست دیں۔ درخواست ایڈمن کی منظوری کے بعد ہی منظور ہوگی۔ ابھی کسی کو رقم نہ بھیجیں۔</p><iframe id="blueTickApplicationFrame" title="RoGo Blue Tick درخواست" loading="lazy" style="display:block;width:100%;min-height:820px;border:0;border-radius:12px;background:transparent"></iframe></section>';
  profileSection.insertAdjacentElement('afterend', panel);
  $('toggleBlueTickPanel').addEventListener('click', () => {
    const area = $('blueTickInlinePanel');
    const opening = area.hidden;
    area.hidden = !opening;
    $('toggleBlueTickPanel').setAttribute('aria-expanded', String(opening));
    $('toggleBlueTickPanel').textContent = opening ? 'Blue Tick درخواست بند کریں' : 'RoGo Blue Tick — ایپ کے اندر درخواست دیں';
    if (opening && !$('blueTickApplicationFrame').src) {
      $('blueTickApplicationFrame').src = 'blue-tick-apply.html?embedded=1';
    }
  });
  myProfilePanelReady = true;
}

async function loadMyProfile() {
  ensureMyProfilePanel();
  const currentUser = user;
  if (!currentUser || !myProfilePanelReady) {
    editingPendingProfile = false;
    if (myProfilePanelReady) $('myProfilePanel').hidden = true;
    return;
  }
  try {
    const snap = await getDoc(doc(db, 'profiles', currentUser.uid));
    // Ignore a slow response if the account changed while Firestore was loading.
    if (user?.uid !== currentUser.uid) return;
    if (!snap.exists()) {
      editingPendingProfile = false;
      $('myProfilePanel').hidden = true;
      $('submitProfile').disabled = false;
      $('submitProfile').textContent = 'منظوری کے لیے جمع کریں';
      return;
    }
    const p = snap.data();
    editingPendingProfile = p.status === 'pending';
    const editableFields = ['name','gender','age','province','district','tehsil','city','chak','education','educationDetail','caste','profession','about','photoUrl'];
    if (editingPendingProfile) {
      if($('province'))$('province').value=p.province||'';refreshProfileDistricts(p.district||'');if($('tehsil'))$('tehsil').value=p.tehsil||'';if($('city'))$('city').value=p.city||'';if($('chak'))$('chak').value=p.chak||'';['name','gender','age','education','educationDetail','profession','about','photoUrl'].forEach(id => { if ($(id)) $(id).value = p[id] ?? ''; });
      const casteOptions = [...($('caste')?.options || [])].map(option => option.value);
      if ($('caste')) { if (casteOptions.includes(p.caste || '')) $('caste').value = p.caste || ''; else { $('caste').value = 'دیگر'; if ($('casteCustom')) $('casteCustom').value = p.caste || ''; } }
      $('submitProfile').textContent = 'تبدیلی محفوظ کریں';
      const preview = $('photoPreview');
      if (p.photoUrl && p.photoUrl.startsWith('https://')) { preview.src = p.photoUrl; preview.hidden = false; }
      else { preview.hidden = true; preview.removeAttribute('src'); }
    } else {
      $('submitProfile').disabled = true;
      $('submitProfile').textContent = p.status === 'approved' ? 'پروفائل منظور شدہ ہے' : 'ایڈمن سے رابطہ کریں';
    }
    const statusLabels = {pending:'منظوری کا انتظار ہے — فی الحال صرف آپ کو نظر آتا ہے۔', approved:'آپ کا پروفائل منظور ہو گیا ہے۔', rejected:'آپ کا پروفائل منظور نہیں ہوا۔ ایڈمن سے رابطہ کریں۔'};
    $('myProfileStatus').textContent = statusLabels[p.status] || 'پروفائل کی حالت: ' + (p.status || 'نامعلوم');
    $('myProfileName').replaceChildren(document.createTextNode(p.name || 'RoGo صارف')); if (p.creatorVerified === true) { const badge = document.createElement('span'); badge.className = 'rogo-verified-badge'; badge.setAttribute('role', 'img'); badge.setAttribute('aria-label', 'RoGo verified creator'); badge.title = 'RoGo Verified Creator'; badge.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.2 16.2 4.9 12l-1.8 1.8 6.1 6.1L21 8.1l-1.8-1.8z"/></svg>'; $('myProfileName').append(' ', badge); }
    $('myProfileMeta').textContent = [p.age ? p.age + ' سال' : '', [p.city,p.chak].filter(Boolean).join('، '), p.education, p.profession].filter(Boolean).join(' • ');
    $('myProfileAbout').textContent = p.about || 'ابھی تعارف شامل نہیں کیا گیا۔';
    const avatar = $('myProfilePhoto');
    if (typeof p.photoUrl === 'string' && p.photoUrl.startsWith('https://')) {
      avatar.src = p.photoUrl;
      avatar.hidden = false;
      avatar.onerror = () => { avatar.hidden = true; avatar.removeAttribute('src'); };
    } else {
      avatar.hidden = true;
      avatar.removeAttribute('src');
    }
    $('myProfilePanel').hidden = false;
  } catch (error) {
    if (user?.uid === currentUser.uid) {
      editingPendingProfile = false;
      $('submitProfile').disabled = true;
      console.warn('RoGo profile load failed:', error);
      say('profileMsg', 'آپ کا پروفائل لوڈ نہیں ہو سکا۔ انٹرنیٹ کنکشن یا اکاؤنٹ کی اجازت چیک کریں۔');
    }
  }
}

onAuthStateChanged(auth, currentUser => {
  user = currentUser;
  // Clear any previous account's private profile data before loading the next account.
  editingPendingProfile = false;
  ['name','gender','age','province','district','tehsil','city','chak','education','profession','about','photoUrl'].forEach(id => {
    if ($(id)) $(id).value = '';
  });
  if($('district'))$('district').disabled=true;
  if($('cityOptions'))$('cityOptions').replaceChildren();
  const preview = $('photoPreview');
  if (preview) {
    preview.hidden = true;
    preview.removeAttribute('src');
  }
  if (myProfilePanelReady) $('myProfilePanel').hidden = true;
  $('submitProfile').disabled = !!currentUser && submittingProfileUids.has(currentUser.uid);
  $('submitProfile').textContent = 'منظوری کے لیے جمع کریں';
  resolveAuthReady(currentUser);
  say('authMsg', user ? 'آپ لاگ اِن ہیں: ' + user.email : 'اپنی ای میل اور پاس ورڈ سے لاگ اِن کریں۔');
  $('signup').hidden = !!user;
  $('login').hidden = !!user;
  $('logout').hidden = !user;
  loadMyProfile();
  if (stopNotifications) { stopNotifications(); stopNotifications = null; }
  renderNotificationState([]);
  updatePushButtons();
  if (currentUser) {
    void attachForegroundMessaging();
    const notificationQuery = query(collection(db, 'notifications'), where('uid', '==', currentUser.uid));
    stopNotifications = onSnapshot(notificationQuery, snapshot => {
      if (user?.uid !== currentUser.uid) return;
      const items = snapshot.docs.map(item => ({ id: item.id, ...item.data() }))
        .sort((a,b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      renderNotificationState(items);
    }, error => {
      console.warn('RoGo notifications unavailable:', error);
      const list = $('notificationList');
      if (list) list.textContent = 'نوٹیفیکیشن اس وقت لوڈ نہیں ہو سکے۔';
    });
  }
});

$('submitProfile').onclick = async () => {
  const currentUser = user;
  if (!currentUser) {
    return say('profileMsg', 'پہلے لاگ اِن کریں۔');
  }
  if (submittingProfileUids.has(currentUser.uid)) return;
  const editingExistingProfile = editingPendingProfile;

  const name = $('name').value.trim();
  const gender = $('gender').value;
  const ageText = $('age').value.trim();
  const age = Number(ageText);
  const province = $('province').value.trim();
  const district = $('district').value.trim();
  const tehsil = $('tehsil').value.trim();
  const city = $('city').value.trim();
  const chak = $('chak').value.trim();
  const education = $('education').value.trim();
  const educationDetail = $('educationDetail')?.value.trim() || '';
  const caste = $('caste')?.value.trim() || '';
  const casteCustom = $('casteCustom')?.value.trim() || '';
  const selectedCaste = caste === 'دیگر' || casteCustom ? casteCustom : caste;
  const profession = $('profession').value.trim();
  const about = $('about').value.trim();
  const photoUrl = $('photoUrl').value.trim();

  if (!name || !gender || !ageText || !city || !education || !profession) {
    return say('profileMsg', 'نام، جنس، عمر، شہر، تعلیم اور پیشہ لازمی ہیں۔');
  }

  if (!['male', 'female', 'khawaja_sira'].includes(gender)) {
    return say('profileMsg', 'درست جنس منتخب کریں۔');
  }

  if (!Number.isInteger(age) || age < 18 || age > 130) {
    return say('profileMsg', 'رشتہ پروفائل کے لیے عمر 18 سے 130 سال منتخب کریں۔');
  }

  if (name.length > 80 || province.length > 80 || district.length > 80 || tehsil.length > 80 || city.length > 80 || chak.length > 80 ||
      education.length > 100 || educationDetail.length > 120 || selectedCaste.length > 80 || profession.length > 100 ||
      about.length > 500) {
    return say('profileMsg', 'کسی خانے کی معلومات بہت لمبی ہیں۔ مختصر کریں۔');
  }

  if (photoUrl) {
    try {
      const parsedUrl = new URL(photoUrl);
      if (parsedUrl.protocol !== 'https:' || !parsedUrl.hostname) throw new Error();
    } catch {
      return say('profileMsg', 'تصویر کا درست HTTPS لنک درج کریں۔');
    }
  }

  const data = {
    uid: currentUser.uid,
    name,
    gender,
    age,
    province,
    district,
    tehsil,
    city,
    chak,
    education,
    educationDetail,
    caste: selectedCaste,
    profession,
    about,
    photoUrl,
    status: 'pending',
    createdAt: serverTimestamp()
  };

  submittingProfileUids.add(currentUser.uid);
  $('submitProfile').disabled = true;
  say('profileMsg', 'پروفائل جمع ہو رہی ہے…');

  try {
    if (editingExistingProfile) {
      const { uid, status, createdAt, ...editableData } = data;
      await updateDoc(doc(db, 'profiles', currentUser.uid), editableData);
      if (user?.uid !== currentUser.uid) return;
      say('profileMsg', 'آپ کی تبدیلیاں محفوظ ہو گئیں۔ پروفائل منظوری کے انتظار میں ہے۔');
    } else {
      await setDoc(doc(db, 'profiles', currentUser.uid), data);
      if (user?.uid !== currentUser.uid) return;
      say('profileMsg', 'پروفائل منظوری کے لیے بھیج دی گئی ہے۔ منظوری تک یہ دوسروں کو نظر نہیں آئے گی۔');
    }
    if (user?.uid === currentUser.uid) await loadMyProfile();
  } catch (error) {
    if (user?.uid === currentUser.uid) {
      console.warn('RoGo profile submission failed:', error);
      say('profileMsg', 'پروفائل جمع نہیں ہو سکی۔ انٹرنیٹ کنکشن چیک کرکے دوبارہ کوشش کریں۔');
    }
  } finally {
    submittingProfileUids.delete(currentUser.uid);
    if (user?.uid === currentUser.uid) {
      $('submitProfile').disabled = !editingPendingProfile && !!user && $('myProfilePanel')?.hidden === false;
    }
  }
};

const helpGuidesButton = $('toggleHelpGuides');
if (helpGuidesButton) {
  helpGuidesButton.addEventListener('click', () => {
    const list = $('helpGuideList');
    const opening = list.hidden;
    list.hidden = !opening;
    helpGuidesButton.setAttribute('aria-expanded', String(opening));
    helpGuidesButton.textContent = opening ? 'طریقہ کار کی فہرست بند کریں' : 'تمام طریقہ کار اور ویڈیوز دیکھیں';
    if (opening) list.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

const photoUrlInput = $('photoUrl');
const photoPreview = $('photoPreview');
photoUrlInput.addEventListener('input', () => {
  const value = photoUrlInput.value.trim();
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || !url.hostname) throw new Error();
    photoPreview.src = url.href;
    photoPreview.hidden = false;
    photoPreview.onerror = () => { photoPreview.hidden = true; photoPreview.removeAttribute('src'); };
  } catch {
    photoPreview.hidden = true;
    photoPreview.removeAttribute('src');
  }
});


const reportOptions = {
  rishta: { stages: ['اکاؤنٹ رجسٹریشن','لاگ اِن / پاس ورڈ','پروفائل بنانا','تصویر / دستاویز','پروفائل منظوری','رشتے تلاش کرنا','پروفائل دیکھنا','پسند / فالو','پیغام / رابطہ','Blue Tick','ادائیگی / پیکج','دیگر'], categories: ['اکاؤنٹ نہیں بن رہا','لاگ اِن / پاس ورڈ مسئلہ','موبائل / ای میل تصدیق','پروفائل محفوظ نہیں ہو رہی','غلط معلومات / جعلی پروفائل','جعلی اکاؤنٹ / دھوکا دہی','نامناسب تصویر یا مواد','ہراسانی / بدسلوکی / دھمکی','بلیک میلنگ / فراڈ','پرائیویسی / ذاتی معلومات کا غلط استعمال','تصویر اپ لوڈ / حذف مسئلہ','تلاش یا فلٹر مسئلہ','پیغام / رابطہ مسئلہ','بلاک / رپورٹ مسئلہ','Blue Tick / ادائیگی مسئلہ','ایپ سست / بند / خرابی','تجویز / فیچر کی درخواست','دیگر'] },
  earning: { stages: ['رجسٹریشن','لاگ اِن','اکاؤنٹ / پروفائل','دعوتی لنک','ٹیم / نیٹ ورک','کارکردگی / بونس','والٹ','رقم جمع / ادائیگی','رقم نکلوانا','JazzCash / Easypaisa / بینک','دیگر'], categories: ['اکاؤنٹ / تصدیق مسئلہ','دعوتی لنک کام نہیں کرتا','ٹیم ممبر شامل نہیں ہوا','نیٹ ورک / ٹیم شمار غلط','کمائی / بونس دکھائی نہیں دیتا','والٹ بیلنس مسئلہ','رقم نکلوانے کی درخواست','ادائیگی تاخیر / ناکام','غلط کٹوتی / لین دین','جعلی کمائی / دھوکا دہی','مشکوک سرگرمی / اکاؤنٹ ہیک','پرائیویسی / ڈیٹا مسئلہ','ایپ کی خرابی','تجویز / فیچر کی درخواست','دیگر'] },
  video: { stages: ['رجسٹریشن','لاگ اِن','پروفائل / چینل','ویڈیو دیکھنا','ویڈیو اپ لوڈ','ویڈیو منظوری','لائک / کمنٹ','شیئر / رپورٹ','کریئیٹر / مونیٹائزیشن','دیگر'], categories: ['اکاؤنٹ / لاگ اِن مسئلہ','ویڈیو نہیں چل رہی','ویڈیو اپ لوڈ نہیں ہو رہی','ویڈیو حذف / غائب','کاپی رائٹ / اجازت','چوری شدہ مواد','نامناسب / فحش / نقصان دہ ویڈیو','تشدد / نفرت انگیز مواد','جعلی / گمراہ کن مواد','ہراسانی / دھمکی','لائک / کمنٹ مسئلہ','چینل / کریئیٹر مسئلہ','مونیٹائزیشن / ادائیگی','پرائیویسی / کاپی رائٹ شکایت','ایپ کی خرابی','تجویز / فیچر کی درخواست','دیگر'] },
  callchat: { stages: ['رجسٹریشن','لاگ اِن','پروفائل / رابطہ','چیٹ شروع کرنا','پیغام بھیجنا','آڈیو کال','ویڈیو کال','بلاک / رپورٹ','نوٹیفیکیشن','دیگر'], categories: ['اکاؤنٹ / لاگ اِن مسئلہ','چیٹ نہیں کھلتی','پیغام نہیں جا رہا','پیغام / میڈیا غائب','جعلی اکاؤنٹ / نقالی','ہراسانی / بدسلوکی','دھمکی / بلیک میلنگ','فراڈ / مالی دھوکا','غیر مطلوب / نامناسب مواد','بلاک / رپورٹ مسئلہ','آڈیو / ویڈیو کال مسئلہ','پرائیویسی / حفاظت','اکاؤنٹ ہیک / مشکوک لاگ اِن','ایپ کی خرابی','تجویز / فیچر کی درخواست','دیگر'] },
  ads: { stages: ['رجسٹریشن','اشتہار بنانا','تصویر / ویڈیو شامل کرنا','پلان / قیمت','ادائیگی','ایڈمن منظوری','اشتہار چلنا','نتائج / رپورٹ','دیگر'], categories: ['اشتہار جمع نہیں ہو رہا','مواد / تصویر مسئلہ','غلط / گمراہ کن اشتہار','جعلی کاروبار / فراڈ','غیر قانونی یا ممنوعہ اشتہار','کاپی رائٹ شکایت','ہراسانی / نفرت انگیز مواد','پلان / قیمت مسئلہ','ادائیگی مسئلہ','منظوری میں تاخیر','اشتہار نظر نہیں آ رہا','اکاؤنٹ / پرائیویسی مسئلہ','دیگر'] },
  general: { stages: ['رجسٹریشن سے پہلے','رجسٹریشن','لاگ اِن','ایپ کے اندر','ادائیگی','حفاظت / پرائیویسی','دیگر'], categories: ['اکاؤنٹ مدد','تکنیکی مسئلہ / ایپ خرابی','جعلی اکاؤنٹ / نقالی','فراڈ / دھوکا دہی','ہراسانی / دھمکی / بلیک میلنگ','غلط یا نقصان دہ مواد','پرائیویسی / ڈیٹا کی شکایت','ادائیگی / رقم کا مسئلہ','کاپی رائٹ / مواد کی ملکیت','سکیورٹی / اکاؤنٹ ہیک','تجویز / نئی سہولت','دیگر'] }
};
function refreshReportOptions() {
  const module = $('reportModule')?.value || 'general';
  const data = reportOptions[module] || reportOptions.general;
  for (const [id, values, placeholder] of [['reportStage', data.stages, 'مرحلہ منتخب کریں'], ['reportCategory', data.categories, 'مسئلے کی قسم منتخب کریں']]) {
    const select = $(id);
    if (!select) continue;
    select.replaceChildren(new Option(placeholder, ''));
    values.forEach(value => select.add(new Option(value, value)));
  }
}
$('reportModule')?.addEventListener('change', refreshReportOptions);
refreshReportOptions();

const reportScreenshotInput = $('reportScreenshots');
const reportScreenshotPreview = $('reportScreenshotPreview');
const allowedReportImageTypes = new Set(['image/jpeg','image/png','image/webp']);
function validateReportScreenshots(files) {
  if (files.length > 3) return 'زیادہ سے زیادہ 3 اسکرین شاٹس منتخب کریں۔';
  for (const file of files) {
    if (!allowedReportImageTypes.has(file.type)) return 'صرف JPG، PNG یا WEBP اسکرین شاٹس قبول ہیں۔';
    if (file.size <= 0 || file.size > 5 * 1024 * 1024) return 'ہر اسکرین شاٹ 5 MB یا اس سے کم ہونا چاہیے۔';
  }
  return '';
}
reportScreenshotInput?.addEventListener('change', () => {
  const files = Array.from(reportScreenshotInput.files || []);
  const error = validateReportScreenshots(files);
  if (reportScreenshotPreview) {
    reportScreenshotPreview.replaceChildren();
    files.slice(0,3).forEach(file => {
      const image = document.createElement('img');
      image.alt = 'منتخب اسکرین شاٹ';
      image.src = URL.createObjectURL(file);
      image.onload = () => URL.revokeObjectURL(image.src);
      reportScreenshotPreview.append(image);
    });
  }
  if (error) {
    say('reportMsg', error);
    reportScreenshotInput.value = '';
    reportScreenshotPreview?.replaceChildren();
  } else if (files.length) say('reportMsg', files.length + ' اسکرین شاٹ منتخب ہو گئے ہیں۔');
});


$('checkReport').onclick = async () => {
  const trackingNumber = $('trackingNumber').value.trim();
  const result = $('trackingResult');
  if (!trackingNumber) {
    result.textContent = 'براہِ کرم ٹریکنگ نمبر درج کریں۔';
    return;
  }
  result.textContent = 'شکایت کی معلومات تلاش کی جا رہی ہیں…';
  $('checkReport').disabled = true;
  try {
    await authReady;
    if (!user) {
      result.textContent = 'براہِ کرم اسی RoGo اکاؤنٹ میں لاگ اِن کریں جس سے شکایت جمع کروائی تھی۔';
      return;
    }
    const reportSnapshot = await getDoc(doc(db, 'reports', trackingNumber));
    if (!reportSnapshot.exists()) {
      result.textContent = 'اس ٹریکنگ نمبر سے کوئی شکایت نہیں ملی۔ نمبر دوبارہ چیک کریں۔';
      return;
    }
    const report = reportSnapshot.data();
    if (report.uid !== user.uid) {
      result.textContent = 'یہ شکایت اس اکاؤنٹ سے منسلک نہیں ہے۔ اسی اکاؤنٹ میں لاگ اِن کریں جس سے شکایت جمع کروائی تھی۔';
      return;
    }
    const labels = {open:'نئی', in_progress:'جاری', resolved:'حل شدہ', rejected:'مسترد'};
    result.textContent = 'موضوع: ' + report.subject + '\nحالت: ' + (labels[report.status] || report.status) + '\nایڈمن جواب: ' + (report.adminReply || 'ابھی ایڈمن کا جواب موصول نہیں ہوا۔');
  } catch (error) {
    console.warn('RoGo report lookup failed:', error);
    result.textContent = 'شکایت کی معلومات حاصل نہیں ہو سکیں۔ انٹرنیٹ کنکشن چیک کرکے دوبارہ کوشش کریں۔';
  } finally {
    $('checkReport').disabled = false;
  }
};

$('submitReport').onclick = async () => {
  if (reporting) return;
  await authReady;
  if (!user) return say('reportMsg', 'شکایت جمع کرنے سے پہلے لاگ اِن کریں۔');
  const module = $('reportModule').value;
  const subject = $('reportSubject').value.trim();
  const message = $('reportMessage').value.trim().split(/\s+/).filter(Boolean).join(' ');
  const reportWordCount = message ? message.split(' ').length : 0;
  const screenshots = Array.from(reportScreenshotInput?.files || []);
  const screenshotError = validateReportScreenshots(screenshots);
  if (screenshotError) return say('reportMsg', screenshotError);
  if (!$('reportCategory').value) return say('reportMsg', 'براہِ کرم مسئلے کی قسم منتخب کریں۔');
  if (!subject || !message) return say('reportMsg', 'موضوع اور شکایت کی تفصیل دونوں درج کریں۔');
  if (reportWordCount < 10) return say('reportMsg', 'رپورٹ کم از کم 10 الفاظ میں لکھیں۔ ابھی ' + reportWordCount + ' الفاظ ہیں۔');
  if (subject.length > 100 || message.length > 1500) return say('reportMsg', 'متن مقررہ حد سے زیادہ ہے۔');
  const button = $('submitReport');
  reporting = true;
  button.disabled = true;
  const uploadedRefs = [];
  say('reportMsg', 'رپورٹ اور اسکرین شاٹس محفوظ کیے جا رہے ہیں…');
  try {
    const reportRef = doc(collection(db, 'reports'));
    const attachments = [];
    for (let i = 0; i < screenshots.length; i++) {
      const file = screenshots[i];
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) || ('screenshot-' + (i + 1));
      const fileRef = storageRef(storage, 'reportAttachments/' + user.uid + '/' + reportRef.id + '/' + (i + 1) + '-' + safeName);
      uploadedRefs.push(fileRef);
      await uploadBytes(fileRef, file, { contentType: file.type, customMetadata: { ownerUid: user.uid, reportId: reportRef.id } });
      attachments.push({ url: await getDownloadURL(fileRef), name: safeName, contentType: file.type, size: file.size });
      say('reportMsg', 'اسکرین شاٹ ' + (i + 1) + '/' + screenshots.length + ' اپ لوڈ ہو گیا…');
    }
    await setDoc(reportRef, {
      uid: user.uid, module, stage: $('reportStage').value, category: $('reportCategory').value, subject, message,
      contactWhatsApp: $('reportWhatsApp')?.value.trim() || '', attachments,
      status: 'open', adminReply: '', createdAt: serverTimestamp()
    });
    $('reportSubject').value = '';
    $('reportMessage').value = '';
    if ($('reportWhatsApp')) $('reportWhatsApp').value = '';
    if (reportScreenshotInput) reportScreenshotInput.value = '';
    reportScreenshotPreview?.replaceChildren();
    say('reportMsg', 'آپ کی رپورٹ جمع ہو گئی ہے۔ ٹریکنگ نمبر: ' + reportRef.id);
  } catch (error) {
    await Promise.allSettled(uploadedRefs.map(fileRef => deleteObject(fileRef)));
    console.warn('RoGo report submission failed:', error);
    say('reportMsg', 'رپورٹ جمع نہیں ہو سکی۔ انٹرنیٹ یا تصویر کی اجازت چیک کرکے دوبارہ کوشش کریں۔');
  } finally {
    reporting = false;
    button.disabled = false;
  }
};



let activeSupportChatId = '';
let stopSupportMessages = null;
function renderSupportMessages(snapshot) {
  const box = $('rogoLiveMessages');
  if (!box) return;
  box.replaceChildren();
  if (snapshot.empty) { box.textContent = 'آپ کا پیغام بھیجنے کے بعد جواب یہاں نظر آئے گا۔'; return; }
  const items = snapshot.docs.map(item => ({id:item.id,...item.data()}));
  items.sort((a,b) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0));
  items.forEach(item => {
    const row = document.createElement('p');
    row.className = item.uid === user?.uid ? 'rogo-live-message mine' : 'rogo-live-message';
    row.textContent = (item.uid === user?.uid ? 'آپ: ' : 'RoGo سپورٹ: ') + (item.text || '');
    box.append(row);
  });
  box.scrollTop = box.scrollHeight;
}
$('rogoChat')?.addEventListener('click', async () => {
  await authReady;
  if (!user) { say('reportMsg', 'Live Chat کھولنے سے پہلے لاگ اِن کریں۔'); return; }
  const panel = $('rogoLiveSupport');
  panel.hidden = false;
  if (activeSupportChatId) return;
  $('rogoLiveStatus').textContent = 'محفوظ چیٹ کھولی جا رہی ہے…';
  try {
    const ref = await addDoc(collection(db,'supportChats'), {
      uid:user.uid, module:$('reportModule')?.value || 'general',
      status:'open', lastMessage:'', createdAt:serverTimestamp(), updatedAt:serverTimestamp()
    });
    activeSupportChatId = ref.id;
    if (stopSupportMessages) stopSupportMessages();
    stopSupportMessages = onSnapshot(query(collection(db,'supportChats',activeSupportChatId,'messages')), renderSupportMessages, error => {
      $('rogoLiveStatus').textContent = 'چیٹ لوڈ نہیں ہو سکی۔ دوبارہ کوشش کریں۔';
      console.warn('RoGo live support listener failed:', error);
    });
    $('rogoLiveStatus').textContent = 'RoGo سپورٹ سے رابطہ قائم ہو گیا۔';
  } catch (error) {
    console.warn('RoGo live support could not open:', error);
    $('rogoLiveStatus').textContent = 'Live Chat شروع نہیں ہو سکی؛ بعد میں دوبارہ کوشش کریں۔';
  }
});
$('sendRogoLiveMessage')?.addEventListener('click', async () => {
  await authReady;
  if (!user || !activeSupportChatId) { $('rogoLiveStatus').textContent = 'پہلے RoGo چیٹ کھولیں۔'; return; }
  const field = $('rogoLiveMessage'), value = field.value.trim();
  if (!value || value.length > 1500) return;
  const button = $('sendRogoLiveMessage'); button.disabled = true;
  try {
    await addDoc(collection(db,'supportChats',activeSupportChatId,'messages'), {
      uid:user.uid, text:value, createdAt:serverTimestamp()
    });
    await updateDoc(doc(db,'supportChats',activeSupportChatId), {
      lastMessage:value.slice(0,300), updatedAt:serverTimestamp()
    });
    field.value = '';
    $('rogoLiveStatus').textContent = 'پیغام سپورٹ ٹیم کو بھیج دیا گیا۔';
  } catch (error) {
    console.warn('RoGo live support message failed:', error);
    $('rogoLiveStatus').textContent = 'پیغام نہیں بھیجا جا سکا۔ دوبارہ کوشش کریں۔';
  } finally { button.disabled = false; }
});

function renderNotificationState(items) {
  const bell = $('notificationBell');
  const count = $('notificationCount');
  const list = $('notificationList');
  if (!bell || !count || !list) return;
  const unread = items.filter(item => item.read !== true);
  count.hidden = unread.length === 0;
  count.textContent = unread.length >= 100 ? '1+' : String(unread.length);
  bell.setAttribute('aria-label', 'RoGo notifications: ' + unread.length + ' unread');
  list.replaceChildren();
  if (!items.length) {
    list.textContent = user ? 'ابھی کوئی نوٹیفیکیشن نہیں۔' : 'نوٹیفیکیشن دیکھنے کے لیے لاگ اِن کریں۔';
    return;
  }
  items.slice(0, 50).forEach(item => {
    const row = document.createElement('article');
    row.className = 'notification-item ' + (item.kind === 'good' ? 'notification-good' : 'notification-alert');
    row.setAttribute('role', 'listitem');
    const heading = document.createElement('strong');
    heading.textContent = (item.kind === 'good' ? '🔵 ' : '🔴 ') + (item.title || 'RoGo اطلاع');
    const body = document.createElement('p');
    body.textContent = item.body || '';
    row.append(heading, body);
    if (item.read !== true) {
      const mark = document.createElement('button');
      mark.type = 'button';
      mark.textContent = 'دیکھ لیا';
      mark.addEventListener('click', async () => {
        try { await updateDoc(doc(db, 'notifications', item.id), { read: true }); }
        catch (error) { console.warn('Could not mark notification read:', error); }
      });
      row.append(mark);
    }
    list.append(row);
  });
}
const notificationBell = $('notificationBell');
if (notificationBell) notificationBell.addEventListener('click', () => {
  const panel = $('notificationPanel');
  const opening = panel.hidden;
  panel.hidden = !opening;
  notificationBell.setAttribute('aria-expanded', String(opening));
  if (opening) $('closeNotifications')?.focus();
});
const closeNotifications = $('closeNotifications');
if (closeNotifications) closeNotifications.addEventListener('click', () => {
  $('notificationPanel').hidden = true;
  notificationBell?.setAttribute('aria-expanded', 'false');
  notificationBell?.focus();
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || $('notificationPanel')?.hidden) return;
  $('notificationPanel').hidden = true;
  notificationBell?.setAttribute('aria-expanded', 'false');
  notificationBell?.focus();
});


async function updatePushButtons() {
  const enabled = !!user && ('Notification' in window) && Notification.permission === 'granted' && !!localStorage.getItem('rogoFcmToken') && localStorage.getItem('rogoFcmUid') === user.uid;
  if ($('enablePush')) $('enablePush').hidden = enabled;
  if ($('disablePush')) $('disablePush').hidden = !enabled;
}
async function attachForegroundMessaging() {
  if (foregroundMessagingAttached || !('Notification' in window) || !('serviceWorker' in navigator)) return;
  try {
    if (!(await isSupported())) return;
    const messaging = getMessaging(app);
    onMessage(messaging, async payload => {
      if (Notification.permission !== 'granted') return;
      const title = payload.notification?.title || 'RoGo';
      const options = {
        body: payload.notification?.body || 'آپ کے لیے نئی اطلاع موجود ہے۔',
        icon: '/icons/rogo.svg',
        badge: '/icons/rogo.svg',
        data: { url: payload.data?.url || '/' },
        tag: payload.data?.notificationId || 'rogo-notification'
      };
      try {
        const registration = await navigator.serviceWorker.getRegistration('/firebase-messaging-sw.js')
          || await navigator.serviceWorker.ready;
        await registration.showNotification(title, options);
      } catch (error) {
        console.warn('RoGo foreground notification display failed:', error);
      }
    });
    foregroundMessagingAttached = true;
  } catch (error) {
    console.warn('RoGo foreground messaging unavailable:', error);
  }
}
async function enableMobileNotifications() {
  await authReady;
  if (!user) { $('pushStatus').textContent = 'پہلے RoGo میں لاگ اِن کریں۔'; return; }
  if (!('Notification' in window) || !('serviceWorker' in navigator)) {
    $('pushStatus').textContent = 'یہ براؤزر موبائل نوٹیفیکیشن کی سہولت نہیں دیتا۔';
    return;
  }
  if (!firebaseVapidKey || firebaseVapidKey.length < 80) {
    $('pushStatus').textContent = 'Push سروس ابھی مکمل سیٹ نہیں ہوئی: Firebase VAPID Key درکار ہے۔ فی الحال ایپ کے اندر نوٹیفیکیشن چلتے رہیں گے۔';
    return;
  }
  const button = $('enablePush');
  button.disabled = true;
  try {
    const supported = await isSupported();
    if (!supported) throw new Error('اس ڈیوائس/براؤزر میں Firebase Push دستیاب نہیں۔');
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') throw new Error('آپ نے موبائل نوٹیفیکیشن کی اجازت نہیں دی۔');
    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    const messaging = getMessaging(app);
    const token = await getToken(messaging, { vapidKey: firebaseVapidKey, serviceWorkerRegistration: registration });
    if (!token) throw new Error('اس ڈیوائس کا Push Token نہیں ملا۔');
    await setDoc(doc(db, 'notificationTokens', token), {
      uid: user.uid, token, updatedAt: serverTimestamp()
    });
    localStorage.setItem('rogoFcmToken', token);
    localStorage.setItem('rogoFcmUid', user.uid);
    $('pushStatus').textContent = 'اس ڈیوائس پر RoGo موبائل نوٹیفیکیشن کی اجازت محفوظ ہو گئی۔';
  } catch (error) {
    console.error('RoGo push enable failed:', error);
    $('pushStatus').textContent = 'موبائل نوٹیفیکیشن فعال نہیں ہو سکے؛ براہِ کرم اجازت، انٹرنیٹ اور Firebase سیٹنگ چیک کریں۔';
  } finally {
    button.disabled = false;
    updatePushButtons();
  }
}
async function disableMobileNotifications() {
  const token = localStorage.getItem('rogoFcmToken');
  try {
    if (token && user) await deleteDoc(doc(db, 'notificationTokens', token));
    localStorage.removeItem('rogoFcmToken');
    localStorage.removeItem('rogoFcmUid');
    $('pushStatus').textContent = 'اس ڈیوائس کے لیے RoGo موبائل نوٹیفیکیشن بند کر دیے گئے۔';
  } catch (error) {
    console.warn('RoGo push disable failed:', error);
    $('pushStatus').textContent = 'نوٹیفیکیشن بند نہیں ہو سکے۔ دوبارہ کوشش کریں۔';
  }
  updatePushButtons();
}
$('enablePush')?.addEventListener('click', enableMobileNotifications);
$('disablePush')?.addEventListener('click', disableMobileNotifications);
