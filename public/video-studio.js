import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import { getAuth, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import { getFirestore, collection, doc, setDoc, updateDoc, deleteDoc, getDocs, query, where, orderBy, serverTimestamp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';
import { getStorage, ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-storage.js';
import { firebaseConfig } from './firebase-config.js';

const app = initializeApp(firebaseConfig, 'rogo-video-studio');
const auth = getAuth(app), db = getFirestore(app), storage = getStorage(app);
const MAX_BYTES = 250 * 1024 * 1024;
const TYPES = new Set(['video/mp4', 'video/webm']);
let currentUser = null;
const el = (tag, text, cls) => { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (cls) n.className = cls; return n; };

function buildStudio() {
  const oldUrl = document.getElementById('url');
  oldUrl?.closest('.card')?.setAttribute('hidden', '');
  const host = document.getElementById('feed')?.closest('.card')?.parentElement;
  if (!host || document.getElementById('rogoNativeVideoStudio')) return;
  const panel = el('section', undefined, 'card');
  panel.id = 'rogoNativeVideoStudio';
  panel.innerHTML = '<h2>اپنی ویڈیو اپلوڈ کریں</h2><p>یہاں ویڈیو فائل براہِ راست RoGo پر اپلوڈ ہوگی؛ بیرونی ویڈیو لنک کی ضرورت نہیں۔ فی الحال MP4 اور WebM، زیادہ سے زیادہ 250 MB۔ ہر ویڈیو منظوری کے بعد عوامی فیڈ میں آئے گی۔</p>';
  const titleLabel = el('label', 'ویڈیو کا عنوان'); const title = el('input'); title.maxLength = 100; title.required = true;
  const captionLabel = el('label', 'تفصیل'); const caption = el('textarea'); caption.maxLength = 500; caption.rows = 3;
  const fileLabel = el('label', 'ویڈیو فائل'); const file = el('input'); file.type = 'file'; file.accept = 'video/mp4,video/webm'; file.required = true;
  const submit = el('button', 'RoGo پر ویڈیو اپلوڈ کریں'); submit.type = 'button';
  const progress = el('progress'); progress.max = 100; progress.value = 0; progress.hidden = true;
  const status = el('p', 'لاگ اِن کے بعد اپنی ویڈیو اپلوڈ کریں۔', 'status-message'); status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
  const feedTitle = el('h2', 'RoGo پر اپلوڈ کی گئی ویڈیوز');
  const feed = el('div'); feed.className = 'vgrid'; feed.id = 'rogoNativeVideoFeed';
  const mineTitle = el('h2', 'میری اپلوڈز');
  const mine = el('div'); mine.id = 'rogoNativeVideoMine';
  panel.append(titleLabel, title, captionLabel, caption, fileLabel, file, submit, progress, status, feedTitle, feed, mineTitle, mine);
  host.insertBefore(panel, document.getElementById('feed').closest('.card'));
  submit.addEventListener('click', async () => {
    if (!currentUser) { status.textContent = 'پہلے ہوم پیج سے لاگ اِن کریں۔'; return; }
    const selected = file.files?.[0];
    if (!title.value.trim() || !selected) { status.textContent = 'عنوان اور ویڈیو فائل منتخب کریں۔'; return; }
    if (!TYPES.has(selected.type) || selected.size <= 0 || selected.size > MAX_BYTES) { status.textContent = 'صرف MP4 یا WebM ویڈیو، زیادہ سے زیادہ 250 MB، اپلوڈ کریں۔'; return; }
    submit.disabled = true; file.disabled = true; progress.hidden = false; progress.value = 0;
    status.textContent = 'اپلوڈ شروع ہو رہا ہے…';
    const postRef = doc(collection(db, 'videoPosts'));
    const storagePath = 'videoUploads/' + postRef.id + '/' + selected.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-100);
    try {
      await setDoc(postRef, { uid: currentUser.uid, title: title.value.trim(), caption: caption.value.trim(), status: 'pending', createdAt: serverTimestamp(), videoType: 'upload', uploadState: 'pending', storagePath, contentType: selected.type, sizeBytes: selected.size });
      const task = uploadBytesResumable(ref(storage, storagePath), selected, { contentType: selected.type, customMetadata: { postId: postRef.id, ownerUid: currentUser.uid } });
      await new Promise((resolve, reject) => {
        task.on('state_changed', snap => {
          progress.value = snap.totalBytes ? Math.round((snap.bytesTransferred / snap.totalBytes) * 100) : 0;
          status.textContent = 'ویڈیو اپلوڈ ہو رہی ہے: ' + progress.value + '%';
        }, reject, resolve);
      });
      await updateDoc(postRef, { uploadState: 'ready' });
      title.value = ''; caption.value = ''; file.value = ''; progress.value = 100;
      status.textContent = 'ویڈیو اپلوڈ ہوگئی۔ ایڈمن کی منظوری کے بعد سب کو نظر آئے گی۔';
      await loadNativeFeed(feed, mine);
    } catch (error) {
      console.error('RoGo native video upload failed:', error);
      try { await deleteObject(ref(storage, storagePath)); } catch {}
      try { await deleteDoc(postRef); } catch {}
      status.textContent = 'اپلوڈ مکمل نہیں ہوئی۔ انٹرنیٹ اور فائل چیک کرکے دوبارہ کوشش کریں۔';
    } finally { submit.disabled = false; file.disabled = false; }
  });
  return { feed, mine };
}

async function loadNativeFeed(feed, mine) {
  if (!feed || !mine) return;
  feed.replaceChildren(); mine.replaceChildren();
  try {
    const approved = await getDocs(query(collection(db, 'videoPosts'), where('status', '==', 'approved'), where('videoType', '==', 'upload'), where('uploadState', '==', 'ready'), orderBy('createdAt', 'desc')));
    if (!approved.size) feed.append(el('p', 'ابھی کوئی منظور شدہ RoGo ویڈیو نہیں۔'));
    for (const item of approved.docs) {
      const v = item.data(), card = el('article', undefined, 'vcard');
      card.append(el('h3', v.title || 'RoGo Video'));
      if (v.caption) card.append(el('p', v.caption));
      try {
        const player = el('video'); player.controls = true; player.preload = 'metadata'; player.playsInline = true;
        player.style.width = '100%'; player.style.maxHeight = '70vh'; player.style.background = '#111'; player.style.borderRadius = '14px';
        player.src = await getDownloadURL(ref(storage, v.storagePath)); card.append(player);
      } catch { card.append(el('p', 'یہ ویڈیو فی الحال دستیاب نہیں۔')); }
      feed.append(card);
    }
  } catch (error) { console.error('RoGo approved upload feed failed:', error); feed.append(el('p', 'ویڈیو فیڈ لوڈ نہیں ہو سکی۔')); }
  if (!currentUser) { mine.append(el('p', 'اپنی اپلوڈز دیکھنے کے لیے لاگ اِن کریں۔')); return; }
  try {
    const own = await getDocs(query(collection(db, 'videoPosts'), where('uid', '==', currentUser.uid), where('videoType', '==', 'upload'), orderBy('createdAt', 'desc')));
    if (!own.size) mine.append(el('p', 'ابھی آپ نے کوئی ویڈیو اپلوڈ نہیں کی۔'));
    own.docs.forEach(item => {
      const v = item.data(), row = el('p');
      const labels = { pending: 'منظوری کے انتظار میں', approved: 'منظور شدہ', rejected: 'مسترد' };
      row.textContent = (v.title || 'ویڈیو') + ' — ' + (labels[v.status] || 'نامکمل اپلوڈ');
      mine.append(row);
    });
  } catch (error) { console.error('RoGo own uploads failed:', error); mine.append(el('p', 'آپ کی اپلوڈز لوڈ نہیں ہو سکیں۔')); }
}

const ui = buildStudio();
onAuthStateChanged(auth, user => { currentUser = user; if (ui) void loadNativeFeed(ui.feed, ui.mine); });
