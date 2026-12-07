import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import { getFirestore, doc, setDoc, addDoc, collection, serverTimestamp, getDoc } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const $ = id => document.getElementById(id);

let user = null;
let submitting = false;
let reporting = false;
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

onAuthStateChanged(auth, currentUser => {
  user = currentUser;
  resolveAuthReady(currentUser);
  say('authMsg', user ? 'Logged in: ' + user.email : 'Please login');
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
