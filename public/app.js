import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import { getFirestore, doc, setDoc, addDoc, collection, serverTimestamp, getDoc, updateDoc } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const $ = id => document.getElementById(id);

let user = null;
const submittingProfileUids = new Set();
let reporting = false;
let myProfilePanelReady = false;
let editingPendingProfile = false;
let resolveAuthReady;
const authReady = new Promise(resolve => { resolveAuthReady = resolve; });

const say = (id, message) => {
  $(id).textContent = message;
};

$('signup').onclick = async () => {
  try {
    const credential = await createUserWithEmailAndPassword(
      auth,
      $('email').value.trim(),
      $('password').value
    );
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
  panel.innerHTML = '<div class="section-heading"><div><span class="eyebrow">MY ROGO PROFILE</span><h2>میرا پروفائل</h2><p id="myProfileStatus" class="status-message"></p></div></div><article class="my-profile-card"><img id="myProfilePhoto" class="my-profile-photo" alt="پروفائل تصویر" hidden><div class="my-profile-copy"><h3 id="myProfileName"></h3><p id="myProfileMeta"></p><p id="myProfileAbout"></p></div></article><a class="btn profile-tick-link" href="blue-tick.html">RoGo Blue Tick — Blue Tick درخواست دیں</a>';
  profileSection.insertAdjacentElement('afterend', panel);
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
    const editableFields = ['name','gender','age','province','district','tehsil','city','education','profession','about','photoUrl'];
    if (editingPendingProfile) {
      editableFields.forEach(id => { if ($(id)) $(id).value = p[id] ?? ''; });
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
    $('myProfileName').textContent = p.name || 'RoGo صارف';
    $('myProfileMeta').textContent = [p.age ? p.age + ' سال' : '', p.city, p.education, p.profession].filter(Boolean).join(' • ');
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
      say('profileMsg', 'آپ کا پروفائل لوڈ نہیں ہو سکا: ' + error.message);
    }
  }
}

onAuthStateChanged(auth, currentUser => {
  user = currentUser;
  // Clear any previous account's private profile data before loading the next account.
  editingPendingProfile = false;
  ['name','gender','age','province','district','tehsil','city','education','profession','about','photoUrl'].forEach(id => {
    if ($(id)) $(id).value = '';
  });
  const preview = $('photoPreview');
  if (preview) {
    preview.hidden = true;
    preview.removeAttribute('src');
  }
  if (myProfilePanelReady) $('myProfilePanel').hidden = true;
  $('submitProfile').disabled = !!currentUser && submittingProfileUids.has(currentUser.uid);
  $('submitProfile').textContent = 'منظوری کے لیے جمع کریں';
  resolveAuthReady(currentUser);
  say('authMsg', user ? 'Logged in: ' + user.email : 'Please login');
  loadMyProfile();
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
  const education = $('education').value.trim();
  const profession = $('profession').value.trim();
  const about = $('about').value.trim();
  const photoUrl = $('photoUrl').value.trim();

  if (!name || !gender || !ageText || !city || !education || !profession) {
    return say('profileMsg', 'نام، جنس، عمر، شہر، تعلیم اور پیشہ لازمی ہیں۔');
  }

  if (!['male', 'female', 'khawaja_sira'].includes(gender)) {
    return say('profileMsg', 'درست جنس منتخب کریں۔');
  }

  if (!Number.isInteger(age) || age < 18 || age > 100) {
    return say('profileMsg', 'رشتہ پروفائل کے لیے عمر 18 سے 100 سال ہونی چاہیے۔');
  }

  if (name.length > 80 || province.length > 80 || district.length > 80 || tehsil.length > 80 || city.length > 80 ||
      education.length > 100 || profession.length > 100 ||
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
    education,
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
      say('profileMsg', 'پروفائل جمع نہیں ہو سکی: ' + error.message);
    }
  } finally {
    submittingProfileUids.delete(currentUser.uid);
    if (user?.uid === currentUser.uid) {
      $('submitProfile').disabled = !editingPendingProfile && !!user && $('myProfilePanel')?.hidden === false;
    }
  }
};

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
