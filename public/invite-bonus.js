import { getApps, initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import { getAuth, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import { getFirestore, collection, getCountFromServer, query, where } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const app = getApps().find(item => item.name === '[DEFAULT]') || initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const root = document.querySelector('main') || document.body;

function make(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function inviteUrl(path, uid, appName) {
  const url = new URL(path, location.href);
  url.searchParams.set('ref', uid);
  url.searchParams.set('inviteApp', appName);
  return url.href;
}

function renderInvitePanel(user) {
  document.getElementById('rogoInviteBonusPanel')?.remove();
  // Rishta signup accepts an optional inviter link only; invite dashboard lives inside the other RoGo apps.
  if (document.body.classList.contains('rogo-rishta-page') || !user) return;
  const panel = make('section', undefined, 'card rogo-invite-bonus');
  panel.id = 'rogoInviteBonusPanel';
  panel.append(make('h2', 'Invite & Earn — دوستوں کو بلائیں'));
  panel.append(make('p', 'اپنا لنک شیئر کریں۔ آپ کے لنک سے شامل ہونے والے ممبر کی دعوت محفوظ ہوگی۔ اہل اور تصدیق شدہ حقیقی آمدنی پر بونس ایڈمن کی منظوری کے بعد والٹ میں شامل ہوگا۔ صرف نئے ممبر کی فیس یا ڈپازٹ پر بونس نہیں ملے گا۔'));
  const count = make('p', 'آپ کی ٹیم: گنتی لوڈ ہو رہی ہے…', 'muted');
  count.id = 'rogoInviteTeamCount';
  panel.append(count);
  const apps = [
    ['video', 'RoGo Video', 'index.html'],
    ['earning', 'RoGo Earning', 'index.html'],
    ['callchat', 'RoGo WhatsApp / Chat', 'index.html'],
    ['rishta', 'RoGo Rishta', 'rishta.html']
  ];
  for (const [key, label, path] of apps) {
    const row = make('div', undefined, 'rogo-invite-row');
    const link = make('input');
    link.readOnly = true;
    link.value = inviteUrl(path, user.uid, key);
    link.setAttribute('aria-label', label + ' دعوتی لنک');
    const copy = make('button', label + ' لنک کاپی کریں');
    copy.type = 'button';
    const status = make('small', '', 'muted');
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(link.value);
        status.textContent = 'لنک کاپی ہوگیا۔';
      } catch {
        link.focus(); link.select();
        status.textContent = 'لنک منتخب ہے؛ Copy کریں۔';
      }
    });
    row.append(link, copy, status);
    panel.append(row);
  }
  panel.append(make('p', 'نوٹ: بونس کی شرح اور ادائیگی صرف تصدیق شدہ آمدنی، نافذ شدہ شرائط اور ایڈمن منظوری کے بعد فعال ہوگی؛ فی الحال کوئی مقررہ رقم یا ادائیگی کا وعدہ نہیں۔', 'muted'));
  root.insertBefore(panel, root.firstChild);
  getCountFromServer(query(collection(db, 'referrals'), where('inviterUid', '==', user.uid)))
    .then(snapshot => { count.textContent = 'آپ کی ٹیم: ' + snapshot.data().count + ' ممبرز'; })
    .catch(error => { console.warn('Invite team count unavailable:', error); count.textContent = 'آپ کی ٹیم کی گنتی فی الحال دستیاب نہیں۔'; });
}

onAuthStateChanged(auth, renderInvitePanel);
