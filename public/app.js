import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import { getFirestore, doc, setDoc, addDoc, collection, serverTimestamp, getDoc, updateDoc } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const $ = id => document.getElementById(id);

let user = null;
let submitting = false;
let reporting = false;
let myProfilePanelReady = false;
let resolveAuthReady;
const authReady = new Promise(resolve => { resolveAuthReady = resolve; });

const say = (id, message) => {
  $(id).textContent = message;
};

$('signup').onclick = async () => {
  try {
    await createUserWithEmailAndPassword(
      auth,
      $('email').value.trim(),
      $('password').value
    );
    say('authMsg', 'Account created');
  } catch (error) {
    say('authMsg', error.message);
  }
};

$('login').onclick = async () => {
  try {
    await signInWithEmailAndPassword(
      auth,
      $('email').value.trim(),
      $('password').value
    );
    say('authMsg', 'Logged in');
  } catch (error) {
    say('authMsg', error.message);
  }
};

$('logout').onclick = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    say('authMsg', error.message);
  }
};

function ensureMyProfilePanel() {
  if (myProfilePanelReady) return;
  const profileSection = $('profile');
  if (!profileSection) return;
  const panel = document.createElement('section');
  panel.className = 'card';
  panel.id = 'myProfilePanel';
  panel.hidden = true;
  panel.innerHTML = '<div class="section-heading"><div><span class="eyebrow">MY ROGO PROFILE</span><h2>میرا پروفائل</h2><p id="myProfileStatus" class="status-message"></p></div></div><div id="myProfileDetails" class="notice"></div><div id="myProfileEdit" class="my-profile-edit" hidden><h3>پروفائل میں ترمیم</h3><div class="form-grid"><div><label for="editName">نام</label><input id="editName" maxlength="80"></div><div><label for="editAge">عمر</label><input id="editAge" type="number" min="18" max="100"></div><div><label for="editCity">شہر</label><input id="editCity" maxlength="80"></div><div><label for="editEducation">تعلیم</label><input id="editEducation" maxlength="100"></div><div><label for="editProfession">پیشہ</label><input id="editProfession" maxlength="100"></div></div><label for="editAbout">اپنے بارے میں</label><textarea id="editAbout" rows="3" maxlength="500"></textarea><div class="actions"><button id="saveMyProfile" type="button">تبدیلیاں محفوظ کریں</button><button id="cancelMyProfileEdit" class="button-outline" type="button">منسوخ</button></div></div><div class="actions"><button id="editMyProfile" type="button" class="button-outline" hidden>پروفائل میں ترمیم</button><a class="btn profile-tick-link" href="blue-tick.html">RoGo Blue Tick — Blue Tick درخواست دیں</a></div><p id="myProfileEditMsg" class="status-message" role="status"></p>';
  profileSection.insertAdjacentElement('afterend', panel);
  myProfilePanelReady = true;
}

async function loadMyProfile() {
  ensureMyProfilePanel();
  if (!user || !myProfilePanelReady) {
    if (myProfilePanelReady) $('myProfilePanel').hidden = true;
    return;
  }
  try {
    const snap = await getDoc(doc(db, 'profiles', user.uid));
    if (!snap.exists()) {
      $('myProfilePanel').hidden = true;
      return;
    }
    const p = snap.data();
    const statusLabels = {pending:'منظوری کا انتظار ہے — فی الحال صرف آپ کو نظر آتا ہے۔', approved:'آپ کا پروفائل منظور ہو گیا ہے۔', rejected:'آپ کا پروفائل منظور نہیں ہوا۔ ایڈمن سے رابطہ کریں۔'};
    $('myProfileStatus').textContent = statusLabels[p.status] || 'پروفائل کی حالت: ' + (p.status || 'نامعلوم');
    $('myProfileDetails').textContent = [p.name, p.age ? p.age + ' سال' : '', p.city, p.education, p.profession, p.about].filter(Boolean).join(' • ');
    $('editName').value = p.name || '';
    $('editAge').value = p.age || '';
    $('editCity').value = p.city || '';
    $('editEducation').value = p.education || '';
    $('editProfession').value = p.profession || '';
    $('editAbout').value = p.about || '';
    $('editMyProfile').hidden = p.status !== 'pending';
    $('myProfileEdit').hidden = true;
    $('myProfilePanel').hidden = false;
  } catch (error) {
    say('profileMsg', 'آپ کا پروفائل لوڈ نہیں ہو سکا: ' + error.message);
  }
}


$('editMyProfile').onclick = () => {
  $('myProfileEdit').hidden = false;
  $('myProfileEditMsg').textContent = '';
};
$('cancelMyProfileEdit').onclick = () => {
  $('myProfileEdit').hidden = true;
  loadMyProfile();
};
$('saveMyProfile').onclick = async () => {
  if (!user) return say('myProfileEditMsg', 'پہلے لاگ اِن کریں۔');
  const values = {
    name: $('editName').value.trim(),
    age: Number($('editAge').value),
    city: $('editCity').value.trim(),
    education: $('editEducation').value.trim(),
    profession: $('editProfession').value.trim(),
    about: $('editAbout').value.trim()
  };
  if (!values.name || !values.city || !values.education || !values.profession ||
      !Number.isInteger(values.age) || values.age < 18 || values.age > 100) {
    return say('myProfileEditMsg', 'نام، عمر، شہر، تعلیم اور پیشہ درست درج کریں۔');
  }
  if (values.name.length > 80 || values.city.length > 80 ||
      values.education.length > 100 || values.profession.length > 100 ||
      values.about.length > 500) {
    return say('myProfileEditMsg', 'کسی خانے کی معلومات مقررہ حد سے زیادہ ہیں۔');
  }
  const button = $('saveMyProfile');
  button.disabled = true;
  say('myProfileEditMsg', 'تبدیلیاں محفوظ ہو رہی ہیں…');
  try {
    await updateDoc(doc(db, 'profiles', user.uid), values);
    say('myProfileEditMsg', 'آپ کی تبدیلیاں محفوظ ہو گئی ہیں۔');
    await loadMyProfile();
  } catch (error) {
    say('myProfileEditMsg', 'تبدیلیاں محفوظ نہیں ہو سکیں: ' + error.message);
  } finally {
    button.disabled = false;
  }
};

onAuthStateChanged(auth, currentUser => {
  user = currentUser;
  resolveAuthReady(currentUser);
  say('authMsg', user ? 'Logged in: ' + user.email : 'Please login');
  loadMyProfile();
});

$('submitProfile').onclick = async () => {
  if (submitting) return;

  if (!user) {
    return say('profileMsg', 'پہلے لاگ اِن کریں۔');
  }

  const name = $('name').value.trim();
  const gender = $('gender').value;
  const ageText = $('age').value.trim();
  const age = Number(ageText);
  const city = $('city').value.trim();
  const education = $('education').value.trim();
  const profession = $('profession').value.trim();
  const about = $('about').value.trim();
  // Keep an empty photoUrl for compatibility with the current Firestore schema.
  const photoUrl = ''; 

  if (!name || !gender || !ageText || !city || !education || !profession) {
    return say('profileMsg', 'نام، جنس، عمر، شہر، تعلیم اور پیشہ لازمی ہیں۔');
  }

  if (!['male', 'female', 'khawaja_sira'].includes(gender)) {
    return say('profileMsg', 'درست جنس منتخب کریں۔');
  }

  if (!Number.isInteger(age) || age < 18 || age > 100) {
    return say('profileMsg', 'رشتہ پروفائل کے لیے عمر 18 سے 100 سال ہونی چاہیے۔');
  }

  if (name.length > 80 || city.length > 80 ||
      education.length > 100 || profession.length > 100 ||
      about.length > 500) {
    return say('profileMsg', 'کسی خانے کی معلومات بہت لمبی ہیں۔ مختصر کریں۔');
  }

  if (photoUrl) {
    try {
      const parsedUrl = new URL(photoUrl);
      if (parsedUrl.protocol !== 'https:') throw new Error();
    } catch {
      return say('profileMsg', 'تصویر کا درست HTTPS لنک درج کریں۔');
    }
  }

  const data = {
    uid: user.uid,
    name,
    gender,
    age,
    city,
    education,
    profession,
    about,
    photoUrl,
    status: 'pending',
    createdAt: serverTimestamp()
  };

  submitting = true;
  $('submitProfile').disabled = true;
  say('profileMsg', 'پروفائل جمع ہو رہی ہے…');

  try {
    await setDoc(doc(db, 'profiles', user.uid), data);
    say('profileMsg', 'پروفائل منظوری کے لیے بھیج دی گئی ہے۔ منظوری تک یہ دوسروں کو نظر نہیں آئے گی۔');
    await loadMyProfile();
  } catch (error) {
    say('profileMsg', 'پروفائل جمع نہیں ہو سکی: ' + error.message);
  } finally {
    submitting = false;
    $('submitProfile').disabled = false;
  }
};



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
    result.textContent = 'شکایت چیک نہیں ہو سکی (' + (error.code || 'error') + '): ' + error.message;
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
  const message = $('reportMessage').value.trim();
  if (!subject || !message) return say('reportMsg', 'موضوع اور شکایت کی تفصیل دونوں درج کریں۔');
  if (subject.length > 100 || message.length > 1500) return say('reportMsg', 'متن مقررہ حد سے زیادہ ہے۔');
  const button = $('submitReport');
  reporting = true;
  button.disabled = true;
  say('reportMsg', 'شکایت جمع ہو رہی ہے…');
  try {
    const reportRef = await addDoc(collection(db, 'reports'), {
      uid: user.uid, module, subject, message,
      status: 'open', adminReply: '', createdAt: serverTimestamp()
    });
    $('reportSubject').value = '';
    $('reportMessage').value = '';
    say('reportMsg', 'آپ کی شکایت محفوظ ہو گئی ہے۔ ٹریکنگ نمبر: ' + reportRef.id);
  } catch (error) {
    say('reportMsg', 'شکایت جمع نہیں ہو سکی (' + error.code + '): ' + error.message);
  } finally {
    reporting = false;
    button.disabled = false;
  }
};
