import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('public/callchat.html', 'utf8');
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
