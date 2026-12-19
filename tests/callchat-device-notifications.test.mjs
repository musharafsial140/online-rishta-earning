import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const client = readFileSync('public/callchat-device-notifications.js', 'utf8');
const page = readFileSync('public/callchat.html', 'utf8');
const worker = readFileSync('public/firebase-messaging-sw.js', 'utf8');
const rules = readFileSync('firestore.rules', 'utf8');
const backend = readFileSync('functions/index.js', 'utf8');

assert.match(client, /localStorage\.setItem\('rogoCallChatFcmToken',token\)/);
assert.match(client, /localStorage\.setItem\('rogoCallChatFcmUid',user\.uid\)/);
assert.match(client, /localStorage\.getItem\('rogoCallChatFcmToken'\)/);
assert.match(client, /localStorage\.getItem\('rogoCallChatFcmUid'\)/);
assert.match(client, /doc\(db,'callChatNotificationTokens',token\)/);
assert.match(client, /deleteDoc\(doc\(db,'callChatNotificationTokens',token\)\)/);
assert.match(client, /deleteToken\(getMessaging\(app\)\)/);
assert.match(client, /savedUid!==nextUid/, 'device token cleanup runs when account changes or signs out');
assert.match(client, /freshToken!==savedToken/, 'previously opted-in devices detect rotated FCM tokens');
assert.match(client, /setDoc\(doc\(db,'callChatNotificationTokens',freshToken\)/, 'rotated token is registered to the currently authenticated owner');
assert.match(client, /deleteDoc\(doc\(db,'callChatNotificationTokens',savedToken\)\)/, 'old token is removed after the replacement is registered');
assert.match(client, /auth\.currentUser\?\.uid!==user\.uid/, 'token refresh stops if the authenticated account changes');
assert.match(client, /revision!==authRevision/, 'stale auth callbacks cannot overwrite newer account notification state');
assert.doesNotMatch(client, /rogoFcmToken|rogoFcmUid|doc\(db,'notificationTokens'/);
assert.match(client, /Notification\.requestPermission\(\)/);
assert.match(client, /navigator\.serviceWorker\.register\('\/firebase-messaging-sw\.js',\{scope:'\/firebase-messaging\/'\}\)/, 'FCM worker uses a separate scope and cannot replace the main offline app-shell worker');

assert.match(backend, /exports\.notifyRoGoIncomingCall\s*=\s*onDocumentCreated/);
assert.match(backend, /callChatNotificationTokens/);
assert.match(backend, /call\.receiverUid/);
assert.match(backend, /آپ کے RoGo اکاؤنٹ پر کال آ رہی ہے/);
assert.doesNotMatch(backend.slice(backend.indexOf('exports.notifyRoGoIncomingCall')), /callerName/, 'lock-screen notification does not expose a caller display name');
assert.match(rules, /match \/callChatNotificationTokens\/\{tokenId\}/);
assert.match(rules, /request\.resource\.data\.uid == request\.auth\.uid/);

assert.match(worker, /data: \{ \.\.\.payload\.data, url: payload\.data\?\.url \|\| '\/' \}/);
assert.match(worker, /data\.kind === 'incoming_call'/);
assert.match(worker, /destination\.searchParams\.set\('roomId', data\.roomId\)/);
assert.match(worker, /destination\.searchParams\.set\('callId', data\.callId\)/);
assert.match(worker, /safeNotificationTarget\(destination\.href\)/);
assert.match(worker, /url\.origin !== self\.location\.origin/);
assert.match(page, /async function openIncomingCallFromNotification\(\)/);
assert.match(page, /TURN relay is not configured yet/, 'Call & Chat explains the current TURN limitation');
assert.match(page, /Background incoming-call notification code is present/, 'Call & Chat distinguishes implemented notification code from deployment readiness');
assert.match(readFileSync('public/sw.js', 'utf8'), /rogo-shell-v137/, 'installed app shell cache is refreshed for the updated Call & Chat page');
assert.match(page, /call\.receiverUid!==me\.uid\|\|call\.status!=='ringing'/, 'incoming-call route checks receiver identity and live call state');
assert.match(page, /await \$\('start'\)\.onclick\(\)/, 'notification opens the matching direct chat so the existing accept/reject controls can be used');
assert.match(page, /Date\.now\(\)-createdAt>45000/, 'expired incoming-call links are rejected');

console.log('RoGo Call & Chat device notification registration, revocation, and click routing audit passed.');
