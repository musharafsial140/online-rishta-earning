import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('public/callchat.html', 'utf8');
const firestoreRules = readFileSync('firestore.rules', 'utf8');
const helperStart = html.indexOf('function attachRogoRemoteMedia');
const helperEnd = html.indexOf('function watchRogoPeerConnection', helperStart);
assert.ok(helperStart >= 0 && helperEnd > helperStart, 'remote media helper is defined');
const mediaHelper = html.slice(helperStart, helperEnd);
assert.match(mediaHelper, /audio\.srcObject=stream/);
assert.match(mediaHelper, /video\.srcObject=stream/);
assert.match(mediaHelper, /target\.play\?\.\(\)/, 'remote media attempts playback');
assert.match(mediaHelper, /result\.catch\(/, 'autoplay rejection is handled accessibly');

const iceStart = html.indexOf('function watchRogoPeerConnection');
const iceEnd = html.indexOf('function clearRogoCallSubscriptions', iceStart);
assert.ok(iceStart >= 0 && iceEnd > iceStart, 'peer connection state watcher is defined');
const connectionHelper = html.slice(iceStart, iceEnd);
assert.match(connectionHelper, /connectionState/);
assert.match(connectionHelper, /iceConnectionState/);
assert.match(connectionHelper, /state==='failed'/);
assert.match(connectionHelper, /state==='disconnected'/);

assert.equal((html.match(/callPeerConnection\.ontrack=event=>attachRogoRemoteMedia\(event\.streams\?\.\[0\]\|\|new MediaStream\(\[event\.track\]\)\);/g) || []).length, 2, 'caller and receiver handle stream and streamless remote tracks');
assert.equal((html.match(/callPeerConnection\.onconnectionstatechange=/g) || []).length, 0, 'both peers use the shared connection-state watcher');
console.log('RoGo Call & Chat WebRTC media and ICE diagnostics audit passed.');


const permissionStart = html.indexOf('function rogoCallPermissionMessage');
const permissionEnd = html.indexOf('function clearRogoCallSubscriptions', permissionStart);
assert.ok(permissionStart >= 0 && permissionEnd > permissionStart, 'call permission helper is defined');
const permissionHelper = html.slice(permissionStart, permissionEnd);
for (const errorName of ['NotAllowedError','NotFoundError','NotReadableError','OverconstrainedError','NotSupportedError']) {
  assert.ok(permissionHelper.includes(errorName), 'permission helper handles ' + errorName);
}
assert.match(html, /show\(rogoCallPermissionMessage\(e\)\)/, 'caller gets a specific media permission message');
assert.match(html, /setRogoCallStatus\(rogoCallPermissionMessage\(e\)\)/, 'receiver gets a specific media permission message');


const turnStart = html.indexOf('async function getRogoIceServers');
const turnEnd = html.indexOf('function setRogoCallStatus', turnStart);
assert.ok(turnStart >= 0 && turnEnd > turnStart, 'optional TURN credential loader is defined before call status helper');
const turnHelper = html.slice(turnStart, turnEnd);
assert.match(turnHelper, /AbortController/, 'TURN fetch has a timeout/abort path');
assert.match(turnHelper, /cache:'no-store'/, 'TURN credentials are not stored in the HTTP cache');
assert.match(turnHelper, /ROGO_METERED_CREDENTIAL_URL/, 'only the credential-scoped endpoint is configurable');
assert.match(turnHelper, /return fallback/, 'direct STUN fallback remains available when TURN is not configured or unavailable');
assert.match(turnHelper, /server\.urls/, 'TURN response is validated for relay URLs');
assert.equal((html.match(/await createRogoPeerConnection\(\)/g) || []).length, 2, 'caller and receiver both request TURN-aware peer connections');
assert.doesNotMatch(html, /secretKey=/i, 'provider Secret Key must never be embedded in public HTML');
console.log('RoGo optional TURN relay fallback audit passed.');


const historyStart = html.indexOf('const ROGO_CALL_HISTORY_LIMIT=50;');
const historyEnd = html.indexOf('const rogoRtcConfig', historyStart);
assert.ok(historyStart >= 0 && historyEnd > historyStart, 'private call history helpers are defined');
const historyCode = html.slice(historyStart, historyEnd);
assert.match(historyCode, /localStorage\.getItem/);
assert.match(historyCode, /localStorage\.setItem/);
assert.match(historyCode, /ROGO_CALL_HISTORY_LIMIT=50/, 'local history is bounded');
assert.match(historyCode, /clearRogoCallHistory/, 'user can clear local history');
assert.match(historyCode, /durationSeconds/, 'history stores call duration');
assert.match(historyCode, /item\.id\.length<=160/, 'local history rejects oversized record IDs');
assert.match(historyCode, /peerName\.slice\(0,80\)/, 'local history bounds peer display names');
assert.match(historyCode, /allowedStatuses\.includes\(item\.status\)/, 'local history normalizes unknown call states');
assert.match(historyCode, /Math\.min\(86400,Math\.floor\(parsedDuration\)\)/, 'local history bounds malformed durations');
assert.match(historyCode, /Number\.isFinite\(parsedDate\)/, 'local history replaces invalid timestamps');
assert.match(html, /id="rogoCallHistoryList"/, 'call history is visible in the chat UI');
assert.match(html, /finishRogoCall\('ended','no_answer'\)/, 'unanswered outgoing calls are recorded');
assert.match(html, /status:'missed'/, 'expired incoming calls are recorded as missed');
console.log('RoGo Call & Chat local call history audit passed.');

const answerStart = html.indexOf('async function applyRogoCallAnswer');
const answerEnd = html.indexOf('function watchRogoRemoteIce', answerStart);
assert.ok(answerStart >= 0 && answerEnd > answerStart, 'caller answer application helper is defined');
const answerHelper = html.slice(answerStart, answerEnd);
assert.match(answerHelper, /!callPeerConnection\.localDescription/, 'fast callee answer is queued until caller local offer is ready');
assert.match(answerHelper, /pendingRogoCallAnswer=\{id,answer\}/, 'answer is retained during the offer setup race');
assert.match(answerHelper, /setRemoteDescription/, 'queued answer is applied after local description');
assert.match(html, /pendingRogoCallAnswer\?\.id===callRef\.id/, 'caller flushes a fast answer immediately after setting its local offer');
const startCallStart = html.indexOf('async function startRogoCall');
const startCallEnd = html.indexOf('async function acceptRogoCall', startCallStart);
assert.ok(startCallStart >= 0 && startCallEnd > startCallStart, 'outgoing call setup exists');
const startCallBody = html.slice(startCallStart, startCallEnd);
assert.ok(startCallBody.indexOf("callRole='caller'") >= 0 && startCallBody.indexOf("callRole='caller'") < startCallBody.indexOf('await callPeerConnection.setLocalDescription(offer)'), 'caller role is assigned before local SDP so an immediate accepted snapshot can queue its answer');
assert.match(html, /applyRogoCallAnswer\(id,data\.answer\)/, 'accepted call snapshots use the guarded answer helper');
console.log('RoGo Call & Chat fast-answer signaling race audit passed.');

const connectionStart = html.indexOf('function watchRogoPeerConnection');
const connectionEnd = html.indexOf('function clearRogoCallSubscriptions', connectionStart);
const liveConnectionCode = html.slice(connectionStart, connectionEnd);
assert.match(liveConnectionCode, /state==='connected'.*previous\?\.connectedAt/, 'call duration begins only when media connection is established');
assert.doesNotMatch(liveConnectionCode, /status:'accepted',connectedAt:/, 'accepted signaling does not falsely mark media as connected');
assert.match(html, /function stopRogoCallResources\(\)\{pendingRogoCallAnswer=null;applyingRogoCallAnswer=false;/, 'call teardown clears pending signaling state');
console.log('RoGo Call & Chat connected-duration and teardown audit passed.');


const incomingRouteStart = html.indexOf('async function openIncomingCallFromNotification');
const incomingRouteEnd = html.indexOf('let voiceRecorder=', incomingRouteStart);
assert.ok(incomingRouteStart >= 0 && incomingRouteEnd > incomingRouteStart, 'incoming notification route handler is defined');
const incomingRoute = html.slice(incomingRouteStart, incomingRouteEnd);
assert.match(incomingRoute, /participants\.length!==2/, 'incoming route requires an exact two-person direct chat');
assert.match(incomingRoute, /participants\.includes\(me\.uid\)/, 'incoming route verifies the signed-in user belongs to the room');
assert.match(incomingRoute, /call\.callerUid!==otherUid/, 'incoming route binds the caller identity to the other room participant');
assert.match(incomingRoute, /call\.receiverUid!==me\.uid/, 'incoming route binds the receiver identity to the signed-in user');
assert.match(incomingRoute, /createdAt>Date\.now\(\)\+30000/, 'incoming route rejects implausibly future-dated calls');
assert.match(incomingRoute, /Date\.now\(\)-createdAt>45000/, 'incoming route rejects expired ringing calls');
assert.match(incomingRoute, /!\['audio','video'\]\.includes\(callType\)/, 'incoming route accepts only audio and video call types');
console.log('RoGo incoming-call notification identity and freshness audit passed.');


const callerIceStart = firestoreRules.indexOf("match /callerCandidates/{candidateId}");
const receiverIceStart = firestoreRules.indexOf("match /receiverCandidates/{candidateId}");
const callsRulesEnd = firestoreRules.indexOf("match /groupChats/{groupId}", receiverIceStart);
assert.ok(callerIceStart >= 0 && receiverIceStart > callerIceStart && callsRulesEnd > receiverIceStart, 'both call ICE candidate rule blocks exist');
const iceRules = firestoreRules.slice(callerIceStart, callsRulesEnd);
assert.equal((iceRules.match(/callData\(\)\.status in \['ringing','accepted'\]/g) || []).length, 2, 'both caller and receiver can only add ICE candidates while a call is active');
assert.match(iceRules, /request\.auth\.uid == callData\(\)\.callerUid/, 'only the caller can write caller ICE candidates');
assert.match(iceRules, /request\.auth\.uid == callData\(\)\.receiverUid/, 'only the receiver can write receiver ICE candidates');
console.log('RoGo Call & Chat Firestore ICE lifecycle rules audit passed.');


const profileSaveStart = html.indexOf("$('saveCallProfile').onclick=async()=>{");
const profileSaveEnd = html.indexOf("async function refreshCallProfile", profileSaveStart);
assert.ok(profileSaveStart >= 0 && profileSaveEnd > profileSaveStart, 'profile save handler exists');
const profileSave = html.slice(profileSaveStart, profileSaveEnd);
assert.ok(profileSave.indexOf('await refreshCallProfile(user);') >= 0 && profileSave.indexOf('await openIncomingCallFromNotification()') > profileSave.indexOf('await refreshCallProfile(user);'), 'pending incoming notification resumes after a new profile is saved');
const notificationWorker = readFileSync('public/firebase-messaging-sw.js', 'utf8');
assert.match(notificationWorker, /data\.kind === 'incoming_call'/, 'service worker recognizes incoming call notifications');
assert.match(notificationWorker, /searchParams\.set\('incomingCall', '1'\)/, 'notification click routes to incoming call handler');
assert.match(notificationWorker, /searchParams\.set\('roomId', data\.roomId\)/, 'notification click preserves the call room');
assert.match(notificationWorker, /searchParams\.set\('callId', data\.callId\)/, 'notification click preserves the call identifier');
assert.match(notificationWorker, /searchParams\.set\('callType', data\.callType\)/, 'notification click preserves audio or video type');
assert.match(notificationWorker, /url\.origin !== self\.location\.origin/, 'notification click rejects external navigation targets');
console.log('RoGo incoming-call notification resume and service-worker routing audit passed.');
