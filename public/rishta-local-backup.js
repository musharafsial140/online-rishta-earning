/* RoGo Rishta: owner-scoped local profile cache and user-controlled backup/restore. */
(() => {
  'use strict';
  const DB_NAME = 'rogo-rishta-local';
  const DB_VERSION = 1;
  const STORE = 'profiles';
  const FIELD_IDS = ['name','gender','age','country','province','district','city','adda','chak','education','educationDetail','caste','casteCustom','profession','about'];
  const $ = id => document.getElementById(id);
  let uid = null;
  let dbPromise;

  function status(message) {
    const node = $('localBackupStatus');
    if (node) { const parts = String(message).split(' / '); node.textContent = document.documentElement.lang === 'en' ? parts[0] : (parts[1] || parts[0]); }
  }

  function openDb() {
    if (!('indexedDB' in window)) return Promise.reject(new Error('IndexedDB is not supported'));
    if (!dbPromise) dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'uid' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Could not open local database'));
    });
    return dbPromise;
  }

  async function readLocal(ownerUid) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const request = db.transaction(STORE, 'readonly').objectStore(STORE).get(ownerUid);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error('Could not read local profile'));
    });
  }

  async function writeLocal(ownerUid, profile) {
    if (!ownerUid) return;
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, 'readwrite');
      transaction.objectStore(STORE).put({
        uid: ownerUid,
        profile: pickFields(profile),
        savedAt: new Date().toISOString()
      });
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error('Could not save local profile'));
      transaction.onabort = () => reject(transaction.error || new Error('Local save was cancelled'));
    });
  }

  function pickFields(source) {
    const result = {};
    for (const id of FIELD_IDS) {
      if (source && Object.prototype.hasOwnProperty.call(source, id)) {
        const value = source[id];
        result[id] = typeof value === 'string' || typeof value === 'number' ? value : '';
      }
    }
    return result;
  }

  function readForm() {
    const result = {};
    for (const id of FIELD_IDS) {
      const node = $(id);
      if (node) result[id] = node.value;
    }
    return result;
  }

  function applyForm(profile) {
    const safe = pickFields(profile);
    for (const id of FIELD_IDS) {
      const node = $(id);
      if (node && Object.prototype.hasOwnProperty.call(safe, id)) {
        node.value = String(safe[id] ?? '');
        node.dispatchEvent(new Event('input', { bubbles: true }));
        node.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
  }

  async function saveCurrent() {
    if (!uid) {
      status('Please sign in to save this device copy. / مقامی نقل محفوظ کرنے کے لیے لاگ اِن کریں۔');
      return;
    }
    await writeLocal(uid, readForm());
    status('Saved on this device. / اس موبائل پر محفوظ ہوگیا۔');
  }

  function downloadBackup() {
    if (!uid) {
      status('Please sign in before creating a backup. / بیک اَپ بنانے سے پہلے لاگ اِن کریں۔');
      return;
    }
    const payload = {
      format: 'rogo-rishta-profile-backup',
      version: 1,
      uid,
      createdAt: new Date().toISOString(),
      profile: pickFields(readForm())
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'rogo-rishta-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    status('Backup file created. Keep it somewhere safe. / بیک اَپ فائل بن گئی؛ اسے محفوظ رکھیں۔');
  }

  async function restoreBackup(file) {
    if (!uid) throw new Error('Please sign in first. / پہلے لاگ اِن کریں۔');
    if (!file || file.size > 1024 * 1024) throw new Error('Backup file is missing or too large. / بیک اَپ فائل موجود نہیں یا بہت بڑی ہے۔');
    const payload = JSON.parse(await file.text());
    if (payload?.format !== 'rogo-rishta-profile-backup' || payload?.version !== 1 || payload?.uid !== uid || !payload.profile || typeof payload.profile !== 'object') {
      throw new Error('This backup does not belong to the signed-in account. / یہ بیک اَپ موجودہ لاگ اِن اکاؤنٹ کا نہیں ہے۔');
    }
    applyForm(payload.profile);
    await writeLocal(uid, readForm());
    status('Backup restored to this form. Review it, then press Submit to update the server. / بیک اَپ فارم میں بحال ہوگیا؛ جائزہ لے کر جمع کروائیں۔');
  }

  async function clearLocal() {
    if (!uid) return;
    const prompt = document.documentElement.lang === 'en' ? 'Delete only the copy saved on this device? Your server profile will not be deleted.' : 'صرف اس موبائل کی نقل حذف ہوگی، سرور والا پروفائل نہیں۔';
    if (!window.confirm(prompt)) return;
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, 'readwrite');
      transaction.objectStore(STORE).delete(uid);
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error('Could not delete local copy'));
    });
    status('Device copy deleted. Your server profile is unchanged. / موبائل کی نقل حذف ہوگئی؛ سرور والا پروفائل برقرار ہے۔');
  }

  document.addEventListener('input', event => {
    if (!uid || !FIELD_IDS.includes(event.target?.id)) return;
    clearTimeout(window.__rogoLocalSaveTimer);
    window.__rogoLocalSaveTimer = setTimeout(() => {
      writeLocal(uid, readForm()).then(() => status('Saved on this device. / اس موبائل پر محفوظ ہوگیا۔'))
        .catch(() => status('Local save failed. / موبائل پر محفوظ نہیں ہوسکا۔'));
    }, 350);
  });

  document.addEventListener('change', event => {
    if (!uid || !FIELD_IDS.includes(event.target?.id)) return;
    writeLocal(uid, readForm()).catch(() => status('Local save failed. / موبائل پر محفوظ نہیں ہوسکا۔'));
  });

  $('saveLocalProfile')?.addEventListener('click', () => saveCurrent().catch(() => status('Local save failed. / موبائل پر محفوظ نہیں ہوسکا۔')));
  $('downloadProfileBackup')?.addEventListener('click', downloadBackup);
  $('restoreProfileBackup')?.addEventListener('click', () => $('profileBackupFile')?.click());
  $('profileBackupFile')?.addEventListener('change', async event => {
    try { await restoreBackup(event.target.files?.[0]); }
    catch (error) { status(error?.message || 'Backup could not be restored. / بیک اَپ بحال نہیں ہوسکا۔'); }
    finally { event.target.value = ''; }
  });
  $('clearLocalProfile')?.addEventListener('click', () => clearLocal().catch(() => status('Could not delete the local copy. / مقامی نقل حذف نہیں ہوسکی۔')));

  window.addEventListener('rogo:auth-changed', async event => {
    uid = event.detail?.uid || null;
    if (!uid) return;
    try {
      const cached = await readLocal(uid);
      if (cached?.profile && FIELD_IDS.every(id => !$(id)?.value)) applyForm(cached.profile);
      status(cached ? 'A saved device copy is available. / موبائل پر محفوظ نقل موجود ہے۔' : 'Device backup is ready. / مقامی بیک اَپ تیار ہے۔');
    } catch {
      status('Device storage is unavailable. / موبائل کی مقامی اسٹوریج دستیاب نہیں۔');
    }
  });

  window.addEventListener('rogo:profile-loaded', event => {
    const ownerUid = event.detail?.uid;
    if (!ownerUid || ownerUid !== uid) return;
    writeLocal(uid, event.detail.profile || readForm())
      .then(() => status('Your profile is saved on this device. / آپ کا پروفائل اس موبائل پر محفوظ ہے۔'))
      .catch(() => status('Could not update the device copy. / موبائل کی نقل اپ ڈیٹ نہیں ہوسکی۔'));
  });
})();
