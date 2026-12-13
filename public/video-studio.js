import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import { getAuth, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import { getFirestore, collection, doc, setDoc, updateDoc, deleteDoc, getDoc, getDocs, getCountFromServer, addDoc, query, where, orderBy, limit, startAfter, serverTimestamp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';
import { getStorage, ref, uploadBytesResumable, getDownloadURL, getBlob, deleteObject } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-storage.js';
import { firebaseConfig } from './firebase-config.js';

const app = initializeApp(firebaseConfig, 'rogo-video-studio');
const auth = getAuth(app), db = getFirestore(app), storage = getStorage(app);
const MAX_BYTES = 250 * 1024 * 1024;
const TYPES = new Set(['video/mp4', 'video/webm']);
let currentUser = null, channelReady = false, feedCursor = null, feedHasMore = true, feedBusy = false, ownCursor = null, ownHasMore = true, ownBusy = false, activeVideoTab = 'home';
const subscriberCountCache = new Map();
const el = (tag, text, cls) => { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (cls) n.className = cls; return n; };

function buildStudio() {
  const oldUrl = document.getElementById('url');
  oldUrl?.closest('.card')?.setAttribute('hidden', '');
  const host = document.getElementById('feed')?.closest('.card')?.parentElement;
  if (!host || document.getElementById('rogoNativeVideoStudio')) return;
  const panel = el('section', undefined, 'card');
  panel.id = 'rogoNativeVideoStudio';
  panel.innerHTML = '<h2>RoGo Video Creator Studio</h2><p>اپنا چینل بنائیں، Shorts یا Long Video منتخب کریں اور اپنی ویڈیو براہِ راست RoGo پر اپلوڈ کریں۔ MP4/WebM، 720p اور Full HD 1080p سمیت، زیادہ سے زیادہ 250 MB۔ ویڈیو اصل کوالٹی میں محفوظ ہوگی؛ منظوری کے بعد دیکھی اور ڈاؤن لوڈ کی جا سکے گی۔</p>';
  const channelBox = el('section', undefined, 'card');
  channelBox.innerHTML = '<h3>میرا RoGo چینل</h3><p id="rogoChannelStatus">چینل کی معلومات لوڈ ہو رہی ہیں…</p>';
  const channelName = el('input'); channelName.maxLength = 60; channelName.placeholder = 'چینل کا نام';
  const handle = el('input'); handle.maxLength = 24; handle.placeholder = 'چینل ہینڈل مثلاً rogo_creator';
  const description = el('textarea'); description.maxLength = 500; description.rows = 2; description.placeholder = 'چینل کا تعارف';
  const saveChannel = el('button', 'چینل بنائیں / محفوظ کریں'); saveChannel.type = 'button';
  const channelStats = el('p', '');
  channelBox.append(el('label','چینل کا نام'),channelName,el('label','چینل ہینڈل'),handle,el('label','تعارف'),description,saveChannel,channelStats);
  saveChannel.addEventListener('click', async () => {
    if (!currentUser) { document.getElementById('rogoChannelStatus').textContent='پہلے لاگ اِن کریں۔'; return; }
    const name=channelName.value.trim(), slug=handle.value.trim().toLowerCase(), about=description.value.trim();
    if(name.length<2 || !/^[a-z0-9_]{3,24}$/.test(slug) || about.length>500) { document.getElementById('rogoChannelStatus').textContent='چینل کا نام کم از کم 2 حروف اور ہینڈل 3–24 انگریزی حروف/اعداد/underscore میں لکھیں۔'; return; }
    saveChannel.disabled=true;
    try {
      const channelRef=doc(db,'videoChannels',currentUser.uid), existing=await getDoc(channelRef);
      const values={uid:currentUser.uid,channelName:name,handle:slug,description:about,updatedAt:serverTimestamp()};
      if(existing.exists()) await updateDoc(channelRef,values);
      else await setDoc(channelRef,{...values,createdAt:serverTimestamp()});
      channelReady=true; document.getElementById('rogoChannelStatus').textContent='آپ کا چینل محفوظ ہوگیا۔ اب ویڈیو اپلوڈ کر سکتے ہیں۔';
      await loadChannelStats(channelStats);
    } catch(error) { console.error('RoGo channel save failed:',error); document.getElementById('rogoChannelStatus').textContent='چینل محفوظ نہیں ہوا؛ دوبارہ کوشش کریں۔'; }
    finally { saveChannel.disabled=false; }
  });
  const titleLabel = el('label', 'ویڈیو کا عنوان'); const title = el('input'); title.maxLength = 100; title.required = true;
  const formatLabel=el('label','ویڈیو کی قسم'); const format=el('select');
  for(const [value,label] of [['short','Short Video'],['long','Long Video']]){const option=el('option',label);option.value=value;format.append(option);}
  const categoryLabel = el('label', 'Category · ویڈیو کی قسم'); const category = el('select');
  const categories = [['entertainment','Entertainment'],['education','Education'],['islamic','Islamic'],['sports','Sports'],['gaming','Gaming'],['news','News'],['comedy','Comedy'],['music','Music'],['technology','Technology'],['cooking','Cooking'],['travel','Travel'],['beauty','Beauty & Fashion'],['kids','Kids'],['other','Other']];
  for (const [value,label] of categories) { const option=el('option',label); option.value=value; category.append(option); }
  const aiLabel = el('label', 'AI معلومات · درست آپشن منتخب کریں');
  const aiGeneratedWrap=el('label','AI Generated Video'); const aiGenerated=el('input'); aiGenerated.type='checkbox'; aiGeneratedWrap.prepend(aiGenerated);
  const aiVoiceWrap=el('label','AI Voice'); const aiVoice=el('input'); aiVoice.type='checkbox'; aiVoiceWrap.prepend(aiVoice);
  const aiEditedWrap=el('label','AI Edited'); const aiEdited=el('input'); aiEdited.type='checkbox'; aiEditedWrap.prepend(aiEdited);
  const aiThumbnailWrap=el('label','AI Thumbnail'); const aiThumbnail=el('input'); aiThumbnail.type='checkbox'; aiThumbnailWrap.prepend(aiThumbnail);
  const captionLabel = el('label', 'تفصیل'); const caption = el('textarea'); caption.maxLength = 500; caption.rows = 3;
  const fileLabel = el('label', 'ویڈیو فائل'); const file = el('input'); file.type = 'file'; file.accept = 'video/mp4,video/webm'; file.required = true;
  const submit = el('button', 'RoGo پر ویڈیو اپلوڈ کریں'); submit.type = 'button';
  const progress = el('progress'); progress.max = 100; progress.value = 0; progress.hidden = true;
  const status = el('p', 'لاگ اِن کے بعد اپنی ویڈیو اپلوڈ کریں۔', 'status-message'); status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
  const feedTitle = el('h2', 'RoGo پر اپلوڈ کی گئی ویڈیوز');
  const feedSearch = el('input'); feedSearch.id = 'rogoVideoFeedSearch'; feedSearch.type = 'search'; feedSearch.placeholder = 'ویڈیو یا چینل تلاش کریں';
  const feedFilter = el('select'); feedFilter.id = 'rogoVideoFeedFilter';
  for (const [value,label] of [['all','تمام ویڈیوز'],['short','صرف Shorts'],['long','صرف Long Videos']]) { const option=el('option',label); option.value=value; feedFilter.append(option); }
  const categoryFilter=el('select'); categoryFilter.id='rogoVideoCategoryFilter';
  for(const [value,label] of [['all','تمام Categories'],...categories]){const option=el('option',label);option.value=value;categoryFilter.append(option);}
  const aiFilter=el('select'); aiFilter.id='rogoVideoAiFilter';
  for(const [value,label] of [['all','AI اور عام ویڈیوز'],['ai','صرف AI ویڈیوز'],['non-ai','صرف عام ویڈیوز']]){const option=el('option',label);option.value=value;aiFilter.append(option);}
  const feed = el('div'); feed.className = 'vgrid'; feed.id = 'rogoNativeVideoFeed';
  feedSearch.addEventListener('input', applyVideoFilters);
  feedFilter.addEventListener('change', applyVideoFilters);
  categoryFilter.addEventListener('change', applyVideoFilters);
  aiFilter.addEventListener('change', applyVideoFilters);
  const mineTitle = el('h2', 'میری اپلوڈز');
  const mine = el('div'); mine.id = 'rogoNativeVideoMine';
  panel.append(channelBox,titleLabel,title,formatLabel,format,categoryLabel,category,aiLabel,aiGeneratedWrap,aiVoiceWrap,aiEditedWrap,aiThumbnailWrap,captionLabel,caption,fileLabel,file,submit,progress,status,feedTitle,feedSearch,feedFilter,categoryFilter,aiFilter,feed,mineTitle,mine);
  const channelPage=el('section',undefined,'card');channelPage.id='rogoPublicChannelPage';channelPage.hidden=true;
  const channelPageTitle=el('h2','RoGo Channel');const channelPageStatus=el('p','چینل لوڈ ہو رہا ہے…');channelPageStatus.setAttribute('role','status');
  const channelPageAbout=el('p');const channelPageStats=el('p');const channelPageSubscribe=el('button','Subscribe');channelPageSubscribe.type='button';channelPageSubscribe.hidden=true;
  const channelPageVideos=el('div');channelPageVideos.className='vgrid';
  const channelPageBack=el('button','تمام ویڈیوز پر واپس جائیں');channelPageBack.type='button';channelPageBack.onclick=()=>{channelPage.hidden=true;feedTitle.scrollIntoView({behavior:'smooth',block:'start'});};
  channelPage.append(channelPageBack,channelPageTitle,channelPageStatus,channelPageAbout,channelPageStats,channelPageSubscribe,el('h3','چینل کی ویڈیوز'),channelPageVideos);
  panel.append(channelPage);
  const library=el('section',undefined,'card');library.id='rogoVideoLibrary';
  library.append(el('h2','آپ کی ویڈیو لائبریری'));
  const libraryTabs=el('div');libraryTabs.className='rogo-video-library-tabs';
  const historyButton=el('button','Watch History');historyButton.type='button';
  const laterButton=el('button','Watch Later');laterButton.type='button';
  const playlistsButton=el('button','Playlists');playlistsButton.type='button';
  const libraryStatus=el('p','لاگ اِن کریں تاکہ آپ کی لائبریری محفوظ رہے۔');libraryStatus.setAttribute('role','status');
  const libraryList=el('div');libraryList.id='rogoVideoLibraryList';
  libraryTabs.append(historyButton,laterButton,playlistsButton);library.append(libraryTabs,libraryStatus,libraryList);
  const playlistCreate=el('div');playlistCreate.className='rogo-playlist-create';
  const playlistName=el('input');playlistName.maxLength=60;playlistName.placeholder='نئی Playlist کا نام';
  const playlistSave=el('button','Playlist بنائیں');playlistSave.type='button';playlistCreate.append(playlistName,playlistSave);playlistCreate.hidden=true;library.append(playlistCreate);
  panel.append(library);
  let libraryMode='history';
  async function loadLibrary(mode=libraryMode){
    libraryMode=mode;libraryList.replaceChildren();
    historyButton.classList.toggle('is-active',mode==='history');laterButton.classList.toggle('is-active',mode==='later');playlistsButton.classList.toggle('is-active',mode==='playlists');playlistCreate.hidden=mode!=='playlists';
    if(!currentUser){libraryStatus.textContent='لائبریری دیکھنے کے لیے لاگ اِن کریں۔';return}
    libraryStatus.textContent='آپ کی فہرست لوڈ ہو رہی ہے…';
    try{
      const collectionName=mode==='history'?'watchHistory':mode==='later'?'watchLater':'playlists';
      const q=query(collection(db,'videoLibraries',currentUser.uid,collectionName),orderBy(mode==='history'?'watchedAt':mode==='later'?'savedAt':'updatedAt','desc'),limit(50));
      const snap=await getDocs(q);
      if(!snap.size){libraryStatus.textContent=mode==='history'?'ابھی Watch History خالی ہے۔':mode==='later'?'Watch Later میں ابھی کوئی ویڈیو نہیں۔':'ابھی کوئی Playlist نہیں بنائی گئی۔';return}
      for(const saved of snap.docs){
        const data=saved.data(),row=el('div',undefined,'rogo-video-library-row');
        if(mode==='playlists'){
          row.append(el('span',(data.title||'Playlist')+' · نجی Playlist'));
          const open=el('button','Playlist کھولیں');open.type='button';
          open.onclick=async()=>{open.disabled=true;try{const entries=await getDocs(query(collection(db,'videoLibraries',currentUser.uid,'playlists',saved.id,'items'),orderBy('addedAt','desc'),limit(100)));const detail=el('div',undefined,'rogo-playlist-items');if(!entries.size)detail.append(el('p','اس Playlist میں ابھی کوئی ویڈیو نہیں۔'));for(const entry of entries.docs){const itemData=entry.data(),itemRow=el('div',undefined,'rogo-video-library-row');itemRow.append(el('span',itemData.title||'RoGo Video'));const playItem=el('button','چلائیں ▶');playItem.type='button';playItem.onclick=async()=>{playItem.disabled=true;try{const postSnap=await getDoc(doc(db,'videoPosts',entry.id));if(!postSnap.exists())throw new Error('ویڈیو موجود نہیں');const post=postSnap.data();if(post.status!=='approved'||post.uploadState!=='ready'||post.videoType!=='upload'||!post.storagePath)throw new Error('یہ ویڈیو ابھی دستیاب یا منظور شدہ نہیں');const player=el('video');player.controls=true;player.playsInline=true;player.preload='metadata';player.style.width='100%';player.style.maxHeight='60vh';player.style.background='#111';player.style.borderRadius='12px';player.src=await getDownloadURL(ref(storage,post.storagePath));const priorPlayer=itemRow.querySelector('video');priorPlayer?.remove();itemRow.append(player);await player.play().catch(()=>{});libraryStatus.textContent='Playlist ویڈیو چل رہی ہے۔'}catch(error){console.error('Playlist playback failed:',error);libraryStatus.textContent='یہ ویڈیو فی الحال نہیں چل سکی۔'}finally{playItem.disabled=false}};itemRow.append(playItem);const removeItem=el('button','ہٹائیں');removeItem.type='button';removeItem.onclick=async()=>{removeItem.disabled=true;try{await deleteDoc(entry.ref);itemRow.remove();libraryStatus.textContent='Playlist سے ویڈیو ہٹا دی گئی۔'}catch(error){console.error('Playlist item delete failed:',error);removeItem.disabled=false}};itemRow.append(removeItem);detail.append(itemRow)}const prior=row.querySelector('.rogo-playlist-items');prior?.remove();row.append(detail);libraryStatus.textContent='Playlist میں '+entries.size+' ویڈیوز ہیں۔';}catch(error){console.error('Playlist open failed:',error);libraryStatus.textContent='Playlist نہیں کھل سکی۔'}finally{open.disabled=false}};row.append(open);
          const remove=el('button','حذف کریں');remove.type='button';remove.onclick=async()=>{if(!confirm('یہ Playlist حذف کر دیں؟'))return;remove.disabled=true;try{await deleteDoc(saved.ref);row.remove();libraryStatus.textContent='Playlist حذف ہوگئی۔'}catch(error){console.error('Playlist delete failed:',error);remove.disabled=false;libraryStatus.textContent='Playlist حذف نہیں ہوئی۔'}};row.append(remove);
        } else row.append(el('span',data.title||'RoGo Video'));
        if(mode==='later'){
          const remove=el('button','فہرست سے ہٹائیں');remove.type='button';
          remove.onclick=async()=>{remove.disabled=true;try{await deleteDoc(saved.ref);row.remove();libraryStatus.textContent='Watch Later اپڈیٹ ہوگیا۔'}catch(error){console.error('Watch Later remove failed:',error);remove.disabled=false;libraryStatus.textContent='ویڈیو نہیں ہٹی؛ دوبارہ کوشش کریں۔'}};
          row.append(remove);
        }
        libraryList.append(row);
      }
      libraryStatus.textContent=mode==='history'?'حالیہ دیکھی گئی ویڈیوز (زیادہ سے زیادہ 50)':mode==='later'?'آپ کی محفوظ کردہ ویڈیوز (زیادہ سے زیادہ 50)':'آپ کی نجی Playlists';
    }catch(error){console.error('RoGo video library failed:',error);libraryStatus.textContent='لائبریری لوڈ نہیں ہو سکی؛ دوبارہ کوشش کریں۔'}
  }
  historyButton.addEventListener('click',()=>void loadLibrary('history'));
  laterButton.addEventListener('click',()=>void loadLibrary('later'));
  playlistsButton.addEventListener('click',()=>void loadLibrary('playlists'));
  playlistSave.addEventListener('click',async()=>{const title=playlistName.value.trim();if(!currentUser){libraryStatus.textContent='Playlist بنانے کے لیے لاگ اِن کریں۔';return}if(title.length<2){libraryStatus.textContent='Playlist کا نام کم از کم 2 حروف لکھیں۔';return}playlistSave.disabled=true;try{const ref=doc(collection(db,'videoLibraries',currentUser.uid,'playlists'));await setDoc(ref,{playlistId:ref.id,title,visibility:'private',createdAt:serverTimestamp(),updatedAt:serverTimestamp()});playlistName.value='';libraryStatus.textContent='نجی Playlist بن گئی۔';await loadLibrary('playlists')}catch(error){console.error('Playlist create failed:',error);libraryStatus.textContent='Playlist نہیں بنی؛ دوبارہ کوشش کریں۔'}finally{playlistSave.disabled=false}});
  const bottomNav=el('nav',undefined,'rogo-video-bottom-nav');bottomNav.setAttribute('aria-label','RoGo Video navigation');
  const navItems=[['home','⌂','Home'],['shorts','▶','Shorts'],['create','＋','Create'],['subscriptions','▣','Subscriptions'],['you','●','You']];
  for(const [key,symbol,label] of navItems){const button=el('button',symbol+'\\n'+label);button.type='button';button.dataset.videoNav=key;button.setAttribute('aria-label',label);bottomNav.append(button);}
  panel.append(bottomNav);
  host.insertBefore(panel, document.getElementById('feed').closest('.card'));
  bottomNav.addEventListener('click',event=>{
    const button=event.target.closest('button[data-video-nav]');if(!button)return;
    const destination=button.dataset.videoNav;activeVideoTab=destination;
    bottomNav.querySelectorAll('button').forEach(item=>{const active=item===button;item.classList.toggle('is-active',active);item.setAttribute('aria-current',active?'page':'false');});
    if(destination==='create'){title.scrollIntoView({behavior:'smooth',block:'center'});title.focus();return;}
    if(destination==='you'){library.scrollIntoView({behavior:'smooth',block:'start'});void loadLibrary('history');return;}
    if(destination==='subscriptions'){
      if(!currentUser){status.textContent='Subscriptions دیکھنے کے لیے پہلے لاگ اِن کریں۔';return;}
      const subscribed=feed.querySelectorAll('.vcard[data-subscribed="true"]');
      feed.querySelectorAll('.vcard').forEach(card=>{card.hidden=card.dataset.subscribed!=='true';});
      status.textContent=subscribed.length?'آپ کے subscribed چینلز کی لوڈ شدہ ویڈیوز دکھائی جا رہی ہیں۔':'اس وقت لوڈ شدہ ویڈیوز میں کسی subscribed چینل کی ویڈیو نہیں۔';
      feedTitle.scrollIntoView({behavior:'smooth',block:'start'});return;
    }
    feed.querySelectorAll('.vcard').forEach(card=>{card.hidden=destination==='shorts'?card.dataset.videoFormat!=='short':false;});
    status.textContent=destination==='shorts'?'صرف Shorts دکھائی جا رہی ہیں۔':'تمام ویڈیوز دکھائی جا رہی ہیں۔';
    feedTitle.scrollIntoView({behavior:'smooth',block:'start'});
  });
  submit.addEventListener('click', async () => {
    if (!currentUser) { status.textContent = 'پہلے ہوم پیج سے لاگ اِن کریں۔'; return; }
    if (!channelReady) { status.textContent = 'ویڈیو اپلوڈ کرنے سے پہلے اپنا RoGo چینل بنائیں۔'; return; }
    const selected = file.files?.[0];
    if (!title.value.trim() || !selected) { status.textContent = 'عنوان اور ویڈیو فائل منتخب کریں۔'; return; }
    if (!TYPES.has(selected.type) || selected.size <= 0 || selected.size > MAX_BYTES) { status.textContent = 'MP4 یا WebM ویڈیو، زیادہ سے زیادہ 250 MB، اپلوڈ کریں۔'; return; }
    // Inspect the source file without transcoding or reducing its resolution.
    const previewUrl = URL.createObjectURL(selected);
    try {
      const probe = document.createElement('video'); probe.preload = 'metadata'; probe.src = previewUrl;
      await new Promise((resolve,reject)=>{probe.onloadedmetadata=resolve;probe.onerror=()=>reject(new Error('ویڈیو فائل پڑھی نہیں جا سکی۔'))});
      if (Math.max(probe.videoWidth, probe.videoHeight) > 1920) { status.textContent='فی الحال زیادہ سے زیادہ Full HD 1080p ویڈیو اپلوڈ کریں۔'; URL.revokeObjectURL(previewUrl); return; }
      if (Math.min(probe.videoWidth, probe.videoHeight) < 360) { status.textContent='کم از کم 360p ویڈیو اپلوڈ کریں۔'; URL.revokeObjectURL(previewUrl); return; }
      if (!Number.isFinite(probe.duration) || probe.duration <= 0) { status.textContent='ویڈیو کا دورانیہ پڑھا نہیں جا سکا؛ دوسری فائل آزمائیں۔'; URL.revokeObjectURL(previewUrl); return; }
      if (format.value === 'short' && probe.duration > 180) { status.textContent='Short Video زیادہ سے زیادہ 3 منٹ کی ہو سکتی ہے؛ لمبی ویڈیو کے لیے Long Video منتخب کریں۔'; URL.revokeObjectURL(previewUrl); return; }
      if (format.value === 'short' && probe.videoWidth / probe.videoHeight > 1.05) { status.textContent='Short Video کے لیے عمودی یا مربع ویڈیو منتخب کریں۔'; URL.revokeObjectURL(previewUrl); return; }
      URL.revokeObjectURL(previewUrl);
    } catch { URL.revokeObjectURL(previewUrl); status.textContent='اس ویڈیو کی معلومات نہیں پڑھی جا سکیں؛ MP4 یا WebM فائل آزمائیں۔'; return; }
    submit.disabled = true; file.disabled = true; progress.hidden = false; progress.value = 0;
    status.textContent = 'اپلوڈ شروع ہو رہا ہے…';
    const postRef = doc(collection(db, 'videoPosts'));
    const storagePath = 'videoUploads/' + postRef.id + '/' + selected.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-100);
    try {
      await setDoc(postRef, { uid: currentUser.uid, title: title.value.trim(), caption: caption.value.trim(), status: 'pending', createdAt: serverTimestamp(), videoType: 'upload', format: format.value, category: category.value, aiGenerated: aiGenerated.checked, aiVoice: aiVoice.checked, aiEdited: aiEdited.checked, aiThumbnail: aiThumbnail.checked, uploadState: 'pending', storagePath, contentType: selected.type, sizeBytes: selected.size });
      const task = uploadBytesResumable(ref(storage, storagePath), selected, { contentType: selected.type, customMetadata: { postId: postRef.id, ownerUid: currentUser.uid } });
      await new Promise((resolve, reject) => {
        task.on('state_changed', snap => {
          progress.value = snap.totalBytes ? Math.round((snap.bytesTransferred / snap.totalBytes) * 100) : 0;
          status.textContent = 'ویڈیو اپلوڈ ہو رہی ہے: ' + progress.value + '%';
        }, reject, resolve);
      });
      await updateDoc(postRef, { uploadState: 'ready' });
      title.value = ''; caption.value = ''; file.value = ''; aiGenerated.checked=false; aiVoice.checked=false; aiEdited.checked=false; aiThumbnail.checked=false; progress.value = 100;
      status.textContent = 'ویڈیو اپلوڈ ہوگئی۔ ایڈمن کی منظوری کے بعد سب کو نظر آئے گی۔';
      await loadNativeFeed(feed, mine);
    } catch (error) {
      console.error('RoGo native video upload failed:', error);
      try { await deleteObject(ref(storage, storagePath)); } catch {}
      try { await deleteDoc(postRef); } catch {}
      status.textContent = 'اپلوڈ مکمل نہیں ہوئی۔ انٹرنیٹ اور فائل چیک کرکے دوبارہ کوشش کریں۔';
    } finally { submit.disabled = false; file.disabled = false; }
  });
  return { feed, mine, channelName, handle, description, channelStats };
}

async function openPublicChannel(ownerUid) {
  const page=document.getElementById('rogoPublicChannelPage'),title=page?.querySelector('h2'),status=page?.querySelector('[role="status"]'),about=page?.querySelectorAll('p')[1],stats=page?.querySelectorAll('p')[2],subscribe=page?.querySelector('button.rogo-channel-subscribe'),videos=page?.querySelector('.vgrid');
  if(!page||!ownerUid)return;
  page.hidden=false;page.scrollIntoView({behavior:'smooth',block:'start'});
  title.textContent='RoGo Channel';status.textContent='چینل کی معلومات لوڈ ہو رہی ہیں…';about.textContent='';stats.textContent='';videos.replaceChildren();
  const subButton=page.querySelector('button:nth-of-type(2)');subButton.hidden=true;subButton.classList.add('rogo-channel-subscribe');
  try{
    const snap=await getDoc(doc(db,'videoChannels',ownerUid));
    if(!snap.exists()){status.textContent='یہ چینل دستیاب نہیں۔';return}
    const channel=snap.data();title.textContent=channel.channelName||'RoGo Channel';
    status.textContent='@'+(channel.handle||'');about.textContent=channel.description||'اس چینل کا تعارف موجود نہیں۔';
    const count=await getCountFromServer(collection(db,'videoChannels',ownerUid,'subscribers'));
    stats.textContent='سبسکرائبرز: '+count.data().count;
    if(currentUser&&currentUser.uid!==ownerUid){
      const ref=doc(db,'videoChannels',ownerUid,'subscribers',currentUser.uid);
      const refresh=async()=>{const exists=(await getDoc(ref)).exists();subButton.textContent=exists?'Subscribed':'Subscribe';subButton.hidden=false;};
      await refresh();
      subButton.onclick=async()=>{subButton.disabled=true;try{const exists=(await getDoc(ref)).exists();if(exists)await deleteDoc(ref);else await setDoc(ref,{uid:currentUser.uid,createdAt:serverTimestamp()});await refresh();const next=await getCountFromServer(collection(db,'videoChannels',ownerUid,'subscribers'));stats.textContent='سبسکرائبرز: '+next.data().count;subscriberCountCache.set(ownerUid,next.data().count);}catch(error){console.error('Channel subscribe failed:',error);status.textContent='Subscribe اپڈیٹ نہیں ہوا؛ دوبارہ کوشش کریں۔'}finally{subButton.disabled=false};};
    }
    const matching=[...document.querySelectorAll('#rogoNativeVideoFeed .vcard')].filter(card=>card.dataset.ownerUid===ownerUid);
    if(!matching.length)videos.append(el('p','اس وقت اس چینل کی مزید لوڈ شدہ ویڈیوز موجود نہیں۔'));
    matching.forEach(card=>{
      const row=el('article',undefined,'vcard'),heading=card.querySelector('h3')?.textContent||'RoGo Video';
      row.append(el('h4',heading));
      const open=el('button','ویڈیو فیڈ میں دیکھیں');open.type='button';open.onclick=()=>{page.hidden=true;card.scrollIntoView({behavior:'smooth',block:'center'});};
      row.append(open);videos.append(row);
    });
  }catch(error){console.error('Public channel page failed:',error);status.textContent='چینل لوڈ نہیں ہو سکا؛ دوبارہ کوشش کریں۔'}
}
function applyVideoFilters() {
  const search = document.getElementById('rogoVideoFeedSearch')?.value.trim().toLowerCase() || '';
  const format = document.getElementById('rogoVideoFeedFilter')?.value || 'all';
  const category = document.getElementById('rogoVideoCategoryFilter')?.value || 'all';
  const ai = document.getElementById('rogoVideoAiFilter')?.value || 'all';
  document.querySelectorAll('#rogoNativeVideoFeed .vcard').forEach(card => {
    const matchesFormat = format === 'all' || card.dataset.videoFormat === format;
    const matchesCategory = category === 'all' || card.dataset.videoCategory === category;
    const matchesAi = ai === 'all' || (ai === 'ai' ? card.dataset.aiGenerated === 'true' : card.dataset.aiGenerated !== 'true');
    const matchesSearch = !search || (card.dataset.videoSearch || '').includes(search);
    const matchesTab = activeVideoTab === 'shorts' ? card.dataset.videoFormat === 'short' : activeVideoTab === 'subscriptions' ? card.dataset.subscribed === 'true' : true;
    card.hidden = !(matchesFormat && matchesCategory && matchesAi && matchesSearch && matchesTab);
  });
}

async function loadNativeFeed(feed, mine, append = false) {
  if (!feed || !mine || feedBusy) return;
  feedBusy = true;
  if (!append) { feed.replaceChildren(); mine.replaceChildren(); feedCursor = null; feedHasMore = true; }
  feed.querySelector('.rogo-load-more')?.remove();
  try {
    const constraints = [where('status', '==', 'approved'), where('videoType', '==', 'upload'), where('uploadState', '==', 'ready'), orderBy('createdAt', 'desc')];
    if (feedCursor) constraints.push(startAfter(feedCursor));
    constraints.push(limit(20));
    const approved = await getDocs(query(collection(db, 'videoPosts'), ...constraints));
    if (!append && !approved.size) feed.append(el('p', 'ابھی کوئی منظور شدہ RoGo ویڈیو نہیں۔'));
    if (approved.size) feedCursor = approved.docs[approved.docs.length - 1];
    feedHasMore = approved.size === 20;
    let availablePlaylists=[];
    if(currentUser){try{const lists=await getDocs(query(collection(db,'videoLibraries',currentUser.uid,'playlists'),orderBy('updatedAt','desc'),limit(50)));availablePlaylists=lists.docs.map(d=>({id:d.id,title:String(d.data().title||'Playlist')}));}catch(error){console.warn('Playlist choices unavailable:',error);}}
    for (const item of approved.docs) {
      const v = item.data(), card = el('article', undefined, 'vcard');
      card.dataset.videoFormat = v.format || 'long'; card.dataset.videoCategory=v.category||'other'; card.dataset.aiGenerated=String(v.aiGenerated===true); card.dataset.videoSearch = ((v.title || '') + ' ' + (v.caption || '')).toLowerCase(); card.dataset.ownerUid=v.uid||''; card.dataset.subscribed='false';
      card.append(el('h3', (v.format === 'short' ? 'Short · ' : 'Long Video · ') + (v.title || 'RoGo Video')));
      const categoryNames={entertainment:'Entertainment',education:'Education',islamic:'Islamic',sports:'Sports',gaming:'Gaming',news:'News',comedy:'Comedy',music:'Music',technology:'Technology',cooking:'Cooking',travel:'Travel',beauty:'Beauty & Fashion',kids:'Kids',other:'Other'};
      card.append(el('p','Category: '+(categoryNames[v.category]||'Other')+(v.aiGenerated?' · AI Generated':' · عام ویڈیو')+(v.aiVoice?' · AI Voice':'')+(v.aiEdited?' · AI Edited':'')+(v.aiThumbnail?' · AI Thumbnail':'')));
      try {
        const channelSnap = await getDoc(doc(db, 'videoChannels', v.uid));
        if (channelSnap.exists()) {
          const channel = channelSnap.data();
          card.dataset.videoSearch = ((card.dataset.videoSearch || '') + ' ' + (channel.channelName || '') + ' ' + (channel.handle || '')).toLowerCase();
          const channelOpen=el('button','چینل دیکھیں: '+channel.channelName+' · @'+channel.handle);channelOpen.type='button';channelOpen.className='rogo-channel-open';channelOpen.onclick=()=>void openPublicChannel(v.uid);
          card.append(channelOpen);
          const subscribersRef = collection(db, 'videoChannels', v.uid, 'subscribers');
          const subscriberLabel = el('p', 'سبسکرائبرز: شمار ہو رہے ہیں…');
          card.append(subscriberLabel);
          try {
            let subscriberCount = subscriberCountCache.get(v.uid);
            if (subscriberCount === undefined) {
              const count = await getCountFromServer(subscribersRef);
              subscriberCount = count.data().count;
              subscriberCountCache.set(v.uid, subscriberCount);
            }
            subscriberLabel.textContent = 'سبسکرائبرز: ' + subscriberCount;
          } catch (countError) {
            console.warn('RoGo public subscriber count unavailable:', countError);
            subscriberLabel.textContent = 'سبسکرائبرز کی تعداد دستیاب نہیں۔';
          }
          if (currentUser && currentUser.uid !== v.uid) {
            const subscriptionRef = doc(db, 'videoChannels', v.uid, 'subscribers', currentUser.uid);
            const subscription = await getDoc(subscriptionRef);
            card.dataset.subscribed=String(subscription.exists());
            const subscribe = el('button', subscription.exists() ? 'Subscribed' : 'Subscribe');
            subscribe.type = 'button';
            subscribe.setAttribute('aria-label', (subscription.exists() ? 'Unsubscribe from ' : 'Subscribe to ') + (channel.channelName || 'channel'));
            subscribe.onclick = async () => {
              subscribe.disabled = true;
              try {
                const latest = await getDoc(subscriptionRef);
                if (latest.exists()) {
                  await deleteDoc(subscriptionRef);
                  card.dataset.subscribed='false';
                  subscribe.textContent = 'Subscribe';
                  subscribe.setAttribute('aria-label', 'Subscribe to ' + (channel.channelName || 'channel'));
                } else {
                  await setDoc(subscriptionRef, { uid: currentUser.uid, createdAt: serverTimestamp() });
                  card.dataset.subscribed='true';
                  subscribe.textContent = 'Subscribed';
                  subscribe.setAttribute('aria-label', 'Unsubscribe from ' + (channel.channelName || 'channel'));
                }
                const count = await getCountFromServer(subscribersRef);
                subscriberCountCache.set(v.uid, count.data().count);
                subscriberLabel.textContent = 'سبسکرائبرز: ' + count.data().count;
              } catch (error) {
                console.error('RoGo subscription failed:', error);
                subscribe.textContent = 'دوبارہ کوشش کریں';
              } finally { subscribe.disabled = false; }
            };
            card.append(subscribe);
          }
        }
      } catch (error) { console.error('RoGo channel card failed:', error); }
      if (v.caption) card.append(el('p', v.caption));
      try {
        const player = el('video'); player.controls = true; player.preload = 'metadata'; player.playsInline = true;
        player.style.width = '100%'; player.style.maxHeight = '70vh'; player.style.background = '#111'; player.style.borderRadius = '14px';
        const downloadUrl = await getDownloadURL(ref(storage, v.storagePath));
        player.src = downloadUrl; card.dataset.postId=item.id; card.append(player);
        if(currentUser){
          player.addEventListener('play',()=>{void setDoc(doc(db,'videoLibraries',currentUser.uid,'watchHistory',item.id),{postId:item.id,title:String(v.title||'RoGo Video').slice(0,100),ownerUid:String(v.uid||''),watchedAt:serverTimestamp()},{merge:true}).catch(error=>console.warn('Watch history save failed:',error));},{once:true});
          const laterRef=doc(db,'videoLibraries',currentUser.uid,'watchLater',item.id);
          const laterSnap=await getDoc(laterRef);
          const laterButton=el('button',laterSnap.exists()?'Watch Later میں محفوظ ہے':'Watch Later میں محفوظ کریں');
          laterButton.type='button';
          laterButton.onclick=async()=>{laterButton.disabled=true;try{const latest=await getDoc(laterRef);if(latest.exists()){await deleteDoc(laterRef);laterButton.textContent='Watch Later میں محفوظ کریں'}else{await setDoc(laterRef,{postId:item.id,title:String(v.title||'RoGo Video').slice(0,100),ownerUid:String(v.uid||''),savedAt:serverTimestamp()});laterButton.textContent='Watch Later میں محفوظ ہے'}}catch(error){console.error('Watch Later toggle failed:',error);laterButton.textContent='دوبارہ کوشش کریں'}finally{laterButton.disabled=false}};
          card.append(laterButton);
          if(availablePlaylists.length){
            const playlistSelect=el('select');playlistSelect.setAttribute('aria-label','ویڈیو کو Playlist میں شامل کریں');
            const placeholder=el('option','Playlist منتخب کریں');placeholder.value='';playlistSelect.append(placeholder);
            availablePlaylists.forEach(list=>{const option=el('option',list.title);option.value=list.id;playlistSelect.append(option)});
            const addToPlaylist=el('button','Playlist میں شامل کریں');addToPlaylist.type='button';
            addToPlaylist.onclick=async()=>{const playlistId=playlistSelect.value;if(!playlistId){libraryStatus.textContent='پہلے Playlist منتخب کریں۔';return}addToPlaylist.disabled=true;try{const itemRef=doc(db,'videoLibraries',currentUser.uid,'playlists',playlistId,'items',item.id);await setDoc(itemRef,{postId:item.id,title:String(v.title||'RoGo Video').slice(0,100),ownerUid:String(v.uid||''),addedAt:serverTimestamp()});addToPlaylist.textContent='Playlist میں شامل ہوگئی';}catch(error){console.error('Add video to playlist failed:',error);addToPlaylist.textContent='شامل نہیں ہوئی؛ دوبارہ کوشش کریں'}finally{addToPlaylist.disabled=false}};
            card.append(playlistSelect,addToPlaylist);
          }
        }
        const download = el('button','ویڈیو ڈاؤن لوڈ کریں'); download.type='button';
        download.addEventListener('click', async () => {
          download.disabled=true; download.textContent='ڈاؤن لوڈ تیار ہو رہی ہے…';
          try {
            const blob=await getBlob(ref(storage,v.storagePath));
            const objectUrl=URL.createObjectURL(blob), link=document.createElement('a');
            link.href=objectUrl;
            link.download=(v.title||'rogo-video').replace(/[^a-zA-Z0-9_-]/g,'_')+'.'+(v.contentType==='video/webm'?'webm':'mp4');
            document.body.append(link); link.click(); link.remove();
            setTimeout(()=>URL.revokeObjectURL(objectUrl),30000);
            download.textContent='دوبارہ ڈاؤن لوڈ کریں';
          } catch(error) { console.error('RoGo video download failed:',error); download.textContent='ڈاؤن لوڈ ناکام — دوبارہ کوشش کریں'; }
          finally { download.disabled=false; }
        });
        download.className='button secondary'; card.append(download);
      } catch { card.append(el('p', 'یہ ویڈیو فی الحال دستیاب نہیں۔')); }
      if(currentUser){
        const likeRef=doc(db,'videoPosts',item.id,'likes',currentUser.uid);
        const [liked,likeCountSnap,commentDocs]=await Promise.all([
          getDoc(likeRef),
          getCountFromServer(collection(db,'videoPosts',item.id,'likes')),
          getDocs(query(collection(db,'videoPosts',item.id,'comments'),orderBy('createdAt','desc'),limit(10)))
        ]);
        let likeCount=likeCountSnap.data().count;
        const likeButton=el('button',(liked.exists()?'♥ پسندیدہ':'♡ پسند کریں')+' · '+likeCount);
        likeButton.type='button';
        likeButton.onclick=async()=>{likeButton.disabled=true;try{const now=await getDoc(likeRef);if(now.exists()){await deleteDoc(likeRef);likeCount=Math.max(0,likeCount-1)}else{await setDoc(likeRef,{uid:currentUser.uid,createdAt:serverTimestamp()});likeCount+=1}likeButton.textContent=(now.exists()?'♡ پسند کریں':'♥ پسندیدہ')+' · '+likeCount}catch(error){console.error('Like action failed:',error);likeButton.textContent='دوبارہ کوشش کریں'}finally{likeButton.disabled=false}};
        card.append(likeButton);
        const comments=el('section'); comments.className='rogo-video-comments';
        comments.append(el('h4','تبصرے · '+commentDocs.size));
        commentDocs.docs.slice().reverse().forEach(comment=>comments.append(el('p',comment.data().text||'')));
        const commentInput=el('textarea');commentInput.maxLength=1000;commentInput.rows=2;commentInput.placeholder='اپنا تبصرہ لکھیں…';
        const commentButton=el('button','تبصرہ بھیجیں');commentButton.type='button';
        commentButton.onclick=async()=>{const value=commentInput.value.trim();if(value.length<2){commentInput.setCustomValidity('کم از کم دو حروف لکھیں۔');commentInput.reportValidity();return}commentButton.disabled=true;try{await addDoc(collection(db,'videoPosts',item.id,'comments'),{uid:currentUser.uid,text:value,createdAt:serverTimestamp()});commentInput.value='';commentButton.textContent='تبصرہ شامل ہوگیا؛ ریفریش کریں'}catch(error){console.error('Comment action failed:',error);commentButton.textContent='دوبارہ کوشش کریں'}finally{commentButton.disabled=false}};
        comments.append(commentInput,commentButton);card.append(comments);
        const reportPanel=el('section');reportPanel.className='rogo-video-report';
        const reportTitle=el('h4','ویڈیو کی شکایت / Report');
        const reportInput=el('textarea');reportInput.rows=3;reportInput.maxLength=1500;reportInput.placeholder='مسئلہ واضح لکھیں (کم از کم 10 الفاظ)…';reportInput.setAttribute('aria-label','ویڈیو کی شکایت کی وجہ');
        const reportStatus=el('p');reportStatus.setAttribute('role','status');reportStatus.setAttribute('aria-live','polite');
        const reportButton=el('button','شکایت جمع کریں');reportButton.type='button';
        reportButton.onclick=async()=>{
          const message=reportInput.value.trim().split(/\\s+/).filter(Boolean).join(' ');
          const words=message?message.split(' ').length:0;
          if(words<10||message.length>1500){reportStatus.textContent='شکایت کم از کم 10 الفاظ اور زیادہ سے زیادہ 1500 حروف میں لکھیں۔';return}
          reportButton.disabled=true;
          try{
            await addDoc(collection(db,'reports'),{uid:currentUser.uid,module:'video',subject:'Video report: '+String(v.title||'Video').slice(0,75),message,status:'open',adminReply:'',createdAt:serverTimestamp(),videoPostId:item.id});
            reportInput.value='';reportStatus.textContent='شکایت ایڈمن کو بھیج دی گئی ہے۔';
          }catch(error){console.error('RoGo native video report failed:',error);reportStatus.textContent='شکایت جمع نہیں ہوئی؛ دوبارہ کوشش کریں۔';}
          finally{reportButton.disabled=false}
        };
        reportPanel.append(reportTitle,reportInput,reportButton,reportStatus);card.append(reportPanel);
      }
      feed.append(card);
    }
    applyVideoFilters();
    if (feedHasMore) {
      const more = el('button', 'مزید ویڈیوز دیکھیں'); more.type = 'button'; more.className = 'rogo-load-more';
      more.onclick = () => void loadNativeFeed(feed, mine, true);
      feed.append(more);
    }
  } catch (error) { console.error('RoGo approved upload feed failed:', error); feed.append(el('p', 'ویڈیو فیڈ لوڈ نہیں ہو سکی۔')); }
  if (!currentUser) { mine.append(el('p', 'اپنی اپلوڈز دیکھنے کے لیے لاگ اِن کریں۔')); feedBusy = false; return; }
  try {
    if (!append) await loadOwnUploads(mine, false);
  } catch (error) { console.error('RoGo own uploads failed:', error); mine.append(el('p', 'آپ کی اپلوڈز لوڈ نہیں ہو سکیں۔')); }
  feedBusy = false;
}

async function loadOwnUploads(mine, append = false) {
  if (!mine || !currentUser || ownBusy) return;
  ownBusy = true;
  if (!append) { mine.replaceChildren(); ownCursor = null; ownHasMore = true; }
  mine.querySelector('.rogo-own-load-more')?.remove();
  try {
    const constraints = [where('uid', '==', currentUser.uid), where('videoType', '==', 'upload'), orderBy('createdAt', 'desc')];
    if (ownCursor) constraints.push(startAfter(ownCursor));
    constraints.push(limit(20));
    const own = await getDocs(query(collection(db, 'videoPosts'), ...constraints));
    if (!append && !own.size) mine.append(el('p', 'ابھی آپ نے کوئی ویڈیو اپلوڈ نہیں کی۔'));
    if (own.size) ownCursor = own.docs[own.docs.length - 1];
    ownHasMore = own.size === 20;
    if (own.size) mine.append(el('p', 'آپ کی اپلوڈز کی فہرست میں تازہ ترین ویڈیوز پہلے ہیں۔'));
    own.docs.forEach(item => {
      const v = item.data(), row = el('p');
      const labels = { pending: 'منظوری کے انتظار میں', approved: 'منظور شدہ', rejected: 'مسترد' };
      row.textContent = (v.title || 'ویڈیو') + ' — ' + (labels[v.status] || 'نامکمل اپلوڈ');
      mine.append(row);
    });
    if (ownHasMore) {
      const more = el('button', 'مزید اپلوڈز دیکھیں');
      more.type = 'button'; more.className = 'rogo-own-load-more';
      more.addEventListener('click', () => void loadOwnUploads(mine, true));
      mine.append(more);
    } else if (append && own.size) mine.append(el('p', 'تمام اپلوڈز دکھا دی گئی ہیں۔'));
  } catch (error) {
    console.error('RoGo own uploads failed:', error);
    mine.append(el('p', 'آپ کی اپلوڈز لوڈ نہیں ہو سکیں؛ دوبارہ کوشش کریں۔'));
  } finally { ownBusy = false; }
}

async function loadChannelStats(target) {
  if (!currentUser || !target) return;
  try {
    const subscriberCount = await getCountFromServer(collection(db, 'videoChannels', currentUser.uid, 'subscribers'));
    target.textContent = 'آپ کے چینل کے کل سبسکرائبرز: ' + subscriberCount.data().count;
  } catch (error) {
    console.error('Channel stats failed:', error);
    target.textContent = 'سبسکرائبر معلومات دستیاب نہیں؛ بعد میں دوبارہ کوشش کریں۔';
  }
}
async function loadOwnChannel() {
  channelReady = false;
  if (!ui || !currentUser) {
    if (ui) document.getElementById('rogoChannelStatus').textContent = 'چینل بنانے کے لیے لاگ اِن کریں۔';
    return;
  }
  try {
    const snap = await getDoc(doc(db, 'videoChannels', currentUser.uid));
    if (snap.exists()) {
      const channel = snap.data();
      ui.channelName.value = channel.channelName || '';
      ui.handle.value = channel.handle || '';
      ui.description.value = channel.description || '';
      channelReady = true;
      document.getElementById('rogoChannelStatus').textContent = 'آپ کا چینل فعال ہے۔';
      await loadChannelStats(ui.channelStats);
    } else document.getElementById('rogoChannelStatus').textContent = 'ویڈیو اپلوڈ کرنے سے پہلے اپنا RoGo چینل بنائیں۔';
  } catch (error) {
    console.error('RoGo channel load failed:', error);
    document.getElementById('rogoChannelStatus').textContent = 'چینل لوڈ نہیں ہو سکا۔';
  }
}
const ui = buildStudio();
onAuthStateChanged(auth, user => {
  currentUser = user;
  if (!user && ui) {
    ui.mine.replaceChildren();
    ui.channelName.value = '';
    ui.handle.value = '';
    ui.description.value = '';
    ui.channelStats.textContent = '';
    const status = document.getElementById('rogoChannelStatus');
    if (status) status.textContent = 'چینل بنانے کے لیے لاگ اِن کریں۔';
    ownCursor = null;
    ownHasMore = true;
  }
  void loadOwnChannel();
  if (ui) { void loadNativeFeed(ui.feed, ui.mine); if(user) void loadLibrary(libraryMode); else { libraryList.replaceChildren(); libraryStatus.textContent='لائبریری دیکھنے کے لیے لاگ اِن کریں۔'; } }
});
