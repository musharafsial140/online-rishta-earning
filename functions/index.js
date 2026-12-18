'use strict';

const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { defineSecret } = require('firebase-functions/params');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue, Timestamp } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');
const { createHash, createHmac, randomInt, timingSafeEqual } = require('node:crypto');

initializeApp();

const db = getFirestore();
const REGION = 'asia-south1';
const RESEND_API_KEY = defineSecret('RESEND_API_KEY');
const ROGO_OTP_FROM = defineSecret('ROGO_OTP_FROM');
const ROGO_OTP_HASH_SECRET = defineSecret('ROGO_OTP_HASH_SECRET');

function normalizeEmail(value) {
  const email = String(value || '').trim().toLowerCase();
  if (email.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@gmail\.com$/.test(email)) {
    throw new HttpsError('invalid-argument', 'براہِ کرم درست Gmail ایڈریس درج کریں۔');
  }
  return email;
}

function emailKey(email) {
  return createHash('sha256').update(email).digest('hex');
}

function otpDigest(email, code, secret) {
  return createHmac('sha256', secret).update(email + ':' + code).digest('hex');
}

exports.sendCallEmailOtp = onCall(
  { region: REGION, secrets: [RESEND_API_KEY, ROGO_OTP_FROM, ROGO_OTP_HASH_SECRET] },
  async (request) => {
    const email = normalizeEmail(request.data && request.data.email);
    try {
      await getAuth().getUserByEmail(email);
      throw new HttpsError('already-exists', 'اس Gmail پر پہلے اکاؤنٹ موجود ہے۔ لاگ اِن کریں۔');
    } catch (error) {
      if (error instanceof HttpsError) throw error;
      if (error.code !== 'auth/user-not-found') throw new HttpsError('internal', 'اکاؤنٹ کی جانچ نہیں ہو سکی۔');
    }

    const now = Date.now();
    const code = String(randomInt(0, 1000000)).padStart(6, '0');
    const key = emailKey(email);
    const ref = db.collection('callEmailOtpRequests').doc(key);
    const rateRef = db.collection('callEmailOtpRateLimits').doc(key);
    const hashSecret = ROGO_OTP_HASH_SECRET.value();

    await db.runTransaction(async (tx) => {
      const [rateSnap] = await Promise.all([tx.get(rateRef)]);
      const rate = rateSnap.exists ? rateSnap.data() : {};
      const windowStart = Number(rate.windowStartMs || 0);
      const withinHour = windowStart > 0 && now - windowStart < 60 * 60 * 1000;
      const sentCount = withinHour ? Number(rate.sentCount || 0) : 0;
      const lastSentAt = Number(rate.lastSentAtMs || 0);
      if (lastSentAt && now - lastSentAt < 60 * 1000) {
        throw new HttpsError('resource-exhausted', 'نیا OTP بھیجنے سے پہلے 60 سیکنڈ انتظار کریں۔');
      }
      if (sentCount >= 5) {
        throw new HttpsError('resource-exhausted', 'ایک گھنٹے میں OTP بھیجنے کی حد پوری ہوگئی۔ بعد میں کوشش کریں۔');
      }
      tx.set(ref, {
        email,
        otpHash: otpDigest(email, code, hashSecret),
        expiresAt: Timestamp.fromMillis(now + 2 * 60 * 1000),
        attempts: 0,
        createdAt: FieldValue.serverTimestamp()
      });
      tx.set(rateRef, {
        sentCount: sentCount + 1,
        windowStartMs: withinHour ? windowStart : now,
        lastSentAtMs: now,
        updatedAt: FieldValue.serverTimestamp()
      });
    });

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + RESEND_API_KEY.value(),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: ROGO_OTP_FROM.value(),
        to: [email],
        subject: 'RoGo Call & Chat — آپ کا تصدیقی کوڈ',
        text: 'آپ کا RoGo Call & Chat تصدیقی کوڈ ' + code + ' ہے۔ یہ کوڈ 2 منٹ میں ختم ہو جائے گا۔ اگر آپ نے یہ درخواست نہیں کی تو اس ای میل کو نظر انداز کریں۔',
        html: '<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;color:#14243a"><h2 style="color:#0759c7">RoGo Call &amp; Chat</h2><p>آپ کا تصدیقی کوڈ:</p><div style="font-size:32px;letter-spacing:8px;font-weight:700;padding:16px;background:#edf5ff;border-radius:12px;text-align:center">' + code + '</div><p>یہ کوڈ 2 منٹ میں ختم ہو جائے گا۔ اسے کسی کے ساتھ شیئر نہ کریں۔</p></div>'
      })
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      console.error('Resend email delivery failed:', response.status, detail.slice(0, 500));
      throw new HttpsError('unavailable', 'ای میل سروس ابھی OTP نہیں بھیج سکی۔ کچھ دیر بعد دوبارہ کوشش کریں۔');
    }
    return { ok: true, expiresInSeconds: 120, resendAfterSeconds: 60 };
  }
);

exports.verifyCallEmailOtp = onCall(
  { region: REGION, secrets: [ROGO_OTP_HASH_SECRET] },
  async (request) => {
    const email = normalizeEmail(request.data && request.data.email);
    const code = String(request.data && request.data.otp || '').trim();
    if (!/^\d{6}$/.test(code)) throw new HttpsError('invalid-argument', '6 ہندسوں کا OTP درج کریں۔');

    const ref = db.collection('callEmailOtpRequests').doc(emailKey(email));
    const now = Date.now();
    const expected = otpDigest(email, code, ROGO_OTP_HASH_SECRET.value());
    const valid = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) throw new HttpsError('failed-precondition', 'OTP موجود نہیں یا ختم ہو چکا ہے۔ نیا OTP حاصل کریں۔');
      const data = snap.data();
      if (!data.expiresAt || data.expiresAt.toMillis() <= now) {
        tx.delete(ref);
        throw new HttpsError('deadline-exceeded', 'OTP کی مدت ختم ہوگئی۔ نیا کوڈ حاصل کریں۔');
      }
      if (Number(data.attempts || 0) >= 5) {
        tx.delete(ref);
        throw new HttpsError('resource-exhausted', 'غلط کوششوں کی حد پوری ہوگئی۔ نیا OTP حاصل کریں۔');
      }
      const stored = Buffer.from(String(data.otpHash || ''), 'hex');
      const supplied = Buffer.from(expected, 'hex');
      if (stored.length !== supplied.length || !timingSafeEqual(stored, supplied)) {
        const attempts = Number(data.attempts || 0) + 1;
        if (attempts >= 5) tx.delete(ref);
        else tx.update(ref, { attempts });
        return false;
      }
      tx.delete(ref);
      return true;
    });

    if (!valid) throw new HttpsError('permission-denied', 'OTP درست نہیں۔ دوبارہ چیک کریں۔');

    let user;
    try {
      user = await getAuth().getUserByEmail(email);
      throw new HttpsError('already-exists', 'اس Gmail پر پہلے اکاؤنٹ موجود ہے۔ لاگ اِن کریں۔');
    } catch (error) {
      if (error instanceof HttpsError) throw error;
      if (error.code !== 'auth/user-not-found') throw new HttpsError('internal', 'اکاؤنٹ تیار نہیں ہو سکا۔');
    }

    user = await getAuth().createUser({ email, emailVerified: true, disabled: false });
    const customToken = await getAuth().createCustomToken(user.uid, { rogoCallEmailVerified: true });
    return { ok: true, customToken };
  }
);


const ROGO_AI_API_KEY = defineSecret('ROGO_AI_API_KEY');
const AI_BLOCKED_TERMS = ['fuck','motherfucker','bitch','bastard','asshole','shit','لعنتی','حرامی','کمینہ'];
const aiRateKey = value => createHash('sha256').update(String(value || 'anonymous')).digest('hex');

exports.rogoAiAssistant = onCall(
  { region: REGION, secrets: [ROGO_AI_API_KEY] },
  async (request) => {
    const question = String(request.data && request.data.question || '').trim();
    const appName = String(request.data && request.data.app || 'help').slice(0, 40);
    const context = String(request.data && request.data.context || 'RoGo Help Centre').slice(0, 160);
    const school = String(request.data && request.data.school || '').slice(0, 40);
    if (question.length < 3 || question.length > 1500) {
      throw new HttpsError('invalid-argument', 'سوال 3 سے 1500 حروف کے درمیان لکھیں۔');
    }
    const normalized = question.toLowerCase().normalize('NFKC').replace(/[ـًٌٍَُِّْٰ]/g, '');
    if (AI_BLOCKED_TERMS.some(term => normalized.includes(term))) {
      throw new HttpsError('invalid-argument', 'یہ باادب مدد کا مرکز ہے۔ براہِ کرم نامناسب الفاظ حذف کرکے سوال دوبارہ لکھیں۔');
    }
    const ip = request.rawRequest && request.rawRequest.ip || 'unknown';
    const actor = request.auth && request.auth.uid ? 'uid:' + request.auth.uid : 'ip:' + ip;
    const rateRef = db.collection('rogoAiRateLimits').doc(aiRateKey(actor));
    const now = Date.now();
    await db.runTransaction(async tx => {
      const snap = await tx.get(rateRef);
      const data = snap.exists ? snap.data() : {};
      const start = Number(data.windowStartMs || 0);
      const count = start && now - start < 60 * 60 * 1000 ? Number(data.count || 0) : 0;
      if (count >= 15) throw new HttpsError('resource-exhausted', 'AI سوالات کی فی گھنٹہ حد پوری ہوگئی۔ ایک گھنٹے بعد دوبارہ کوشش کریں۔');
      tx.set(rateRef, { windowStartMs: count ? start : now, count: count + 1, updatedAt: FieldValue.serverTimestamp() });
    });
    const isPrayer = appName === 'prayer';
    const isReport = appName === 'report';
    const systemInstruction = isPrayer
      ? 'You are RoGo Islamic guidance assistant. Answer in the language used by the user, Urdu by default. Be respectful and nonjudgmental, including for sensitive health, breastfeeding, menstruation, family and purity questions. Distinguish established consensus from school-specific differences. The selected school is: ' + (school || 'not specified') + '. Never fabricate Quran verses, hadith, citations, page numbers, or fatwas. If you cannot verify a religious ruling, say so and recommend a qualified scholar. For medical issues, provide general information and recommend a clinician; never diagnose. Do not shame the user. Keep answers clear and practical.'
      : isReport
        ? 'You help a user write a clear, factual, respectful support report in the language they used. Do not invent facts, names, dates, evidence, or claim that the report was submitted. Suggest a concise version and remind them to remove passwords, OTPs and private identifiers.'
        : 'You are the AI assistant inside ' + appName + ' (' + context + '). Answer in the language used by the user, Urdu by default. Give practical, concise guidance relevant to this app and its stated context. If a feature or policy is not confirmed in the supplied context, say you are unsure rather than inventing it. Never ask for passwords, OTPs, payment credentials or identity document numbers. For immediate danger or medical emergency, tell the user to contact local emergency services immediately; do not imply that you can dispatch help. Do not claim a report was submitted.';
    let response;
    try {
      response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + encodeURIComponent(ROGO_AI_API_KEY.value()), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(25000),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: 'user', parts: [{ text: 'RoGo context: ' + context + '\\nUser question: ' + question }] }],
          generationConfig: { temperature: 0.25, maxOutputTokens: 900 },
          safetySettings: [
            { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_LOW_AND_ABOVE' },
            { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_LOW_AND_ABOVE' },
            { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
            { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' }
          ]
        })
      });
    } catch (error) {
      console.error('RoGo AI provider request failed:', error && error.name ? error.name : 'network error');
      throw new HttpsError('unavailable', 'AI سروس سے رابطہ نہیں ہو سکا۔ کچھ دیر بعد دوبارہ کوشش کریں۔');
    }
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      console.error('RoGo AI provider error:', response.status, detail.slice(0, 300));
      throw new HttpsError('unavailable', 'AI جواب ابھی دستیاب نہیں۔ کچھ دیر بعد دوبارہ کوشش کریں۔');
    }
    let payload;
    try {
      payload = await response.json();
    } catch (error) {
      console.error('RoGo AI provider returned invalid JSON.');
      throw new HttpsError('unavailable', 'AI سروس کا جواب درست نہیں آیا۔ دوبارہ کوشش کریں۔');
    }
    const answer = (payload.candidates && payload.candidates[0] && payload.candidates[0].content && payload.candidates[0].content.parts || []).map(part => typeof part.text === 'string' ? part.text : '').join(' ').trim();
    if (!answer) throw new HttpsError('unavailable', 'اس سوال کا محفوظ جواب تیار نہیں ہو سکا۔');
    return { answer };
  }
);


// Deliver a privacy-minimal incoming-call push to the receiver's registered devices.
// The Firestore create rule already restricts invitations to approved, unblocked chat participants.
exports.notifyRoGoIncomingCall = onDocumentCreated(
  { document: 'chatRooms/{roomId}/calls/{callId}', region: REGION, retry: true },
  async (event) => {
    const call = event.data && event.data.data();
    if (!call || call.status !== 'ringing' || !call.callerUid || !call.receiverUid) return;
    if (call.callerUid === call.receiverUid || !['audio', 'video'].includes(call.type)) return;

    const callRef = db.doc('chatRooms/' + event.params.roomId + '/calls/' + event.params.callId);
    const [currentCall, roomSnap, callerBlock, receiverBlock] = await Promise.all([
      callRef.get(),
      db.doc('chatRooms/' + event.params.roomId).get(),
      db.doc('userBlocks/' + call.callerUid + '_' + call.receiverUid).get(),
      db.doc('userBlocks/' + call.receiverUid + '_' + call.callerUid).get()
    ]);
    // The create event can arrive after a caller has already cancelled the invitation.
    // Re-check live state and both block directions before notifying any device.
    if (!currentCall.exists || currentCall.get('status') !== 'ringing' ||
        !roomSnap.exists || callerBlock.exists || receiverBlock.exists) return;
    const participants = roomSnap.get('participants');
    if (!Array.isArray(participants) ||
        participants.length !== 2 ||
        !participants.includes(call.callerUid) ||
        !participants.includes(call.receiverUid)) return;

    const tokenSnap = await db.collection('callChatNotificationTokens')
      .where('uid', '==', call.receiverUid).get();
    if (tokenSnap.empty) return;
    const tokenDocs = tokenSnap.docs.filter(doc => {
      const token = doc.get('token');
      return doc.get('uid') === call.receiverUid &&
        typeof token === 'string' && token.length >= 50 && token.length <= 4096;
    });
    if (!tokenDocs.length) return;

    const deliveryRef = db.collection('callChatPushDeliveries')
      .doc(createHash('sha256').update(String(event.params.roomId) + ':' + String(event.params.callId)).digest('hex'));
    const deliveryOwner = String(event.id || event.params.callId);
    const claimed = await db.runTransaction(async (tx) => {
      const snap = await tx.get(deliveryRef);
      const prior = snap.exists ? snap.data() : {};
      if (prior.status === 'sent') return false;
      if (prior.status === 'sending' &&
          Number(prior.leaseUntilMs || 0) > Date.now()) return false;
      tx.set(deliveryRef, {
        status: 'sending',
        owner: deliveryOwner,
        leaseUntilMs: Date.now() + 2 * 60 * 1000,
        updatedAt: FieldValue.serverTimestamp()
      });
      return true;
    });
    if (!claimed) return;

    // A call can be cancelled or blocked after the first validation while tokens
    // are being read. Re-check immediately before sending the push.
    const [latestCall, latestCallerBlock, latestReceiverBlock] = await Promise.all([
      callRef.get(),
      db.doc('userBlocks/' + call.callerUid + '_' + call.receiverUid).get(),
      db.doc('userBlocks/' + call.receiverUid + '_' + call.callerUid).get()
    ]);
    if (!latestCall.exists || latestCall.get('status') !== 'ringing' ||
        latestCallerBlock.exists || latestReceiverBlock.exists) {
      await db.runTransaction(async (tx) => {
        const snap = await tx.get(deliveryRef);
        if (snap.exists && snap.get('owner') === deliveryOwner && snap.get('status') === 'sending') {
          tx.delete(deliveryRef);
        }
      });
      return;
    }

    const callLabel = call.type === 'video' ? 'ویڈیو کال' : 'آڈیو کال';
    const baseMessage = {
      notification: {
        title: 'RoGo پر آنے والی ' + callLabel,
        body: 'آپ کے RoGo اکاؤنٹ پر کال آ رہی ہے۔ تفصیل دیکھنے کے لیے ایپ کھولیں۔'
      },
      data: {
        kind: 'incoming_call',
        roomId: String(event.params.roomId),
        callId: String(event.params.callId),
        callType: call.type,
        url: '/callchat.html'
      },
      android: {
        priority: 'high',
        notification: {
          channelId: 'rogo-calls',
          tag: 'rogo-call-' + String(event.params.callId),
          sound: 'default'
        }
      },
      webpush: {
        headers: { Urgency: 'high' },
        notification: {
          icon: '/icons/callchat.svg',
          badge: '/icons/callchat.svg',
          tag: 'rogo-call-' + String(event.params.callId),
          renotify: true
        }
      }
    };
    let attempted = 0, sent = 0, failed = 0, staleCount = 0;
    const stale = [];
    // FCM multicast accepts at most 500 registration tokens per request.
    try {
      for (let offset = 0; offset < tokenDocs.length; offset += 500) {
        const batch = tokenDocs.slice(offset, offset + 500);
        const result = await getMessaging().sendEachForMulticast({
          ...baseMessage,
          tokens: batch.map(doc => doc.get('token'))
        });
        attempted += batch.length;
        sent += result.successCount;
        failed += result.failureCount;
        result.responses.forEach((response, index) => {
          const code = response.error && response.error.code;
          if (code === 'messaging/registration-token-not-registered' ||
              code === 'messaging/invalid-registration-token') {
            staleCount += 1;
            stale.push(batch[index].ref.delete());
          }
        });
      }
      if (stale.length) await Promise.all(stale);
      // sendEachForMulticast resolves even when every individual send fails.
      // Do not permanently consume the idempotency lease for a transient
      // all-device failure: throw so the trigger can retry after clearing it.
      if (sent === 0 && failed > staleCount) {
        throw new Error('RoGo incoming-call push had no successful device delivery; retrying transient FCM failures.');
      }
      await deliveryRef.set({
        status: sent > 0 ? 'sent' : 'no_valid_tokens',
        owner: deliveryOwner,
        attempted,
        sent,
        failed,
        staleTokensRemoved: staleCount,
        sentAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp()
      });
      console.info('RoGo incoming-call push result', {
        roomId: event.params.roomId,
        callId: event.params.callId,
        attempted,
        sent,
        failed
      });
    } catch (error) {
      await db.runTransaction(async (tx) => {
        const snap = await tx.get(deliveryRef);
        if (snap.exists && snap.get('owner') === deliveryOwner && snap.get('status') === 'sending') {
          tx.delete(deliveryRef);
        }
      });
      throw error;
    }
  }
);
