import { readFile } from 'node:fs/promises';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds
} from '@firebase/rules-unit-testing';
import { collection, doc, deleteDoc, getDoc, getDocs, query, setDoc, updateDoc, where, orderBy, limit, startAfter, serverTimestamp, writeBatch } from 'firebase/firestore';

const projectId = 'demo-rogo-rules';
const rules = await readFile(new URL('../firestore.rules', import.meta.url), 'utf8');
const testEnv = await initializeTestEnvironment({
  projectId,
  firestore: { rules, host: '127.0.0.1', port: 8080 }
});

const profile = (uid, overrides = {}) => ({
  uid, name: 'Test User', gender: 'male', age: 25, country: 'Pakistan', city: 'Lahore', chak: 'Chak 140 EB',
  education: 'University', educationDetail: 'Graduate', profession: 'Farmer', about: '',
  status: 'pending', createdAt: new Date(),
  province: 'Punjab', district: 'Lahore', tehsil: 'Model Town',
  ...overrides
});

try {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'profiles/pending-owner'), profile('pending-owner'));
    await setDoc(doc(context.firestore(), 'profiles/approved-user'), profile('approved-user', { status: 'approved', createdAt: new Date(Date.UTC(2025, 0, 1)) }));
    await setDoc(doc(context.firestore(), 'blueTickApplications/private-blue-tick'), { uid: 'pending-owner', email: 'private@example.test', status: 'published' });
    await setDoc(doc(context.firestore(), 'reports/private-report'), { uid: 'pending-owner', status: 'published', message: 'Private complaint' });
    for (let i = 0; i < 24; i++) {
      const uid = 'approved-page-' + i;
      await setDoc(doc(context.firestore(), 'profiles/' + uid), profile(uid, {
        status: 'approved',
        createdAt: new Date(Date.UTC(2026, 0, i + 1))
      }));
    }
  });

  const owner = testEnv.authenticatedContext('pending-owner').firestore();
  const globalUser = testEnv.authenticatedContext('global-user').firestore();
  const stranger = testEnv.authenticatedContext('stranger').firestore();
  // Members outside Pakistan can submit country/region/city profiles without local Adda/Chak fields.
  await assertSucceeds(setDoc(doc(globalUser, 'profiles/global-user'), profile('global-user', {
    country: 'United States', province: 'California', district: 'Los Angeles County', city: 'Los Angeles', chak: ''
  })));
  await assertSucceeds(getDoc(doc(globalUser, 'profiles/global-user')));
  const admin = testEnv.authenticatedContext('admin', { email: 'creationsm786@gmail.com', email_verified: true }).firestore();
  const unverifiedAdmin = testEnv.authenticatedContext('unverified-admin', { email: 'creationsm786@gmail.com', email_verified: false }).firestore();

  await testEnv.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'earningWithdrawals/seeded-review-test'), {
      uid: 'pending-owner', amount: 250, method: 'JazzCash', account: '03001234567',
      status: 'pending', createdAt: new Date()
    });
  });
  await assertFails(updateDoc(doc(stranger, 'earningWithdrawals/seeded-review-test'), {
    status: 'paid', reviewedAt: serverTimestamp(), reviewedBy: 'stranger'
  }));
  await assertSucceeds(updateDoc(doc(admin, 'earningWithdrawals/seeded-review-test'), {
    status: 'paid', reviewedAt: serverTimestamp(), reviewedBy: 'admin'
  }));
  await assertFails(updateDoc(doc(unverifiedAdmin, 'earningWithdrawals/seeded-review-test'), {
    status: 'rejected', reviewedAt: serverTimestamp(), reviewedBy: 'unverified-admin'
  }));

  // Rishta media privacy settings are owner-managed and remain hidden until profile approval.
  await assertSucceeds(setDoc(doc(owner, 'rishtaMediaSettings/pending-owner'), {
    uid: 'pending-owner', visibility: 'private', selectedViewerUids: [],
    photoPath: 'rishtaMedia/pending-owner/photo.png', videoPath: '', updatedAt: serverTimestamp()
  }));
  await assertFails(getDoc(doc(stranger, 'rishtaMediaSettings/pending-owner')));
  await assertSucceeds(getDoc(doc(owner, 'rishtaMediaSettings/pending-owner')));
  await assertFails(setDoc(doc(stranger, 'rishtaMediaSettings/stranger'), {
    uid: 'pending-owner', visibility: 'public', selectedViewerUids: [],
    photoPath: '', videoPath: '', updatedAt: serverTimestamp()
  }));

  await assertSucceeds(setDoc(doc(owner, 'rishtaMediaSettings/pending-owner'), {
    uid: 'pending-owner', visibility: 'public', selectedViewerUids: [],
    photoPath: 'rishtaMedia/pending-owner/photo.png', videoPath: '', updatedAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(doc(stranger, 'rishtaMediaSettings/pending-owner')));
  // Public media metadata must not become a carrier for arbitrary private profile fields.
  await assertFails(setDoc(doc(owner, 'rishtaMediaSettings/pending-owner'), {
    uid: 'pending-owner', visibility: 'public', selectedViewerUids: [],
    photoPath: 'rishtaMedia/pending-owner/photo.png', videoPath: '',
    phoneE164: '+923001234567', updatedAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(owner, 'rishtaMediaSettings/pending-owner'), {
    uid: 'pending-owner', visibility: 'public', selectedViewerUids: [],
    photoPath: 'rishtaMedia/another-user/photo.png', videoPath: '', updatedAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(owner, 'rishtaMediaSettings/pending-owner'), {
    uid: 'pending-owner', visibility: 'public', selectedViewerUids: Array.from({ length: 101 }, (_, i) => 'viewer-' + i),
    photoPath: '', videoPath: '', updatedAt: serverTimestamp()
  }));
  await assertSucceeds(setDoc(doc(owner, 'rishtaMediaSettings/pending-owner'), {
    uid: 'pending-owner', visibility: 'selected', selectedViewerUids: ['stranger'],
    photoPath: '', videoPath: '', updatedAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(doc(stranger, 'rishtaMediaSettings/pending-owner')));
  await assertFails(getDoc(doc(globalUser, 'rishtaMediaSettings/pending-owner')));

  const anonymous = testEnv.unauthenticatedContext().firestore();
  // An unverified account using the admin email must not receive admin privileges.
  await assertFails(getDoc(doc(unverifiedAdmin, 'reports/private-report')));

  // Optional private phone details are owner-only and no SIM/network choice is collected.
  const privatePhone = doc(owner, 'userPrivate/pending-owner');
  await assertSucceeds(setDoc(privatePhone, {
    phoneE164: '+923001234567', phoneCountryCode: '+92', updatedAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(privatePhone));
  await assertFails(getDoc(doc(stranger, 'userPrivate/pending-owner')));
  await assertFails(updateDoc(privatePhone, { phoneE164: 'not-a-phone' }));
  await assertSucceeds(updateDoc(privatePhone, {
    phoneE164: '+14155552671', phoneCountryCode: '+1', updatedAt: serverTimestamp()
  }));
  await assertFails(updateDoc(privatePhone, {
    phoneE164: '+14155552671', phoneCountryCode: '+1', phoneNetwork: 'Other', updatedAt: serverTimestamp()
  }));


  // RoGo Call & Chat: phone-verified profiles, participant-only rooms, and block enforcement.
  const callerOne = testEnv.authenticatedContext('caller-one', { phone_number: '+923001111111' }).firestore();
  const callerTwo = testEnv.authenticatedContext('caller-two', { phone_number: '+923002222222' }).firestore();
  const callerOutsider = testEnv.authenticatedContext('caller-outsider', { phone_number: '+923003333333' }).firestore();
  const workerPhoneUser = testEnv.authenticatedContext('worker-phone-user', { phone_verified: true, phone_e164: '+923004444444' }).firestore();
  const workerPhoneWithoutNumber = testEnv.authenticatedContext('worker-phone-no-number', { phone_verified: true }).firestore();
  await assertSucceeds(setDoc(doc(workerPhoneUser, 'callProfiles/worker-phone-user'), {
    uid: 'worker-phone-user', name: 'Worker Phone', about: '', photoUrl: '', status: 'active',
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(workerPhoneWithoutNumber, 'callProfiles/worker-phone-no-number'), {
    uid: 'worker-phone-no-number', name: 'Missing Phone Claim', about: '', photoUrl: '', status: 'active',
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));
  const callerOneProfile = doc(callerOne, 'callProfiles/caller-one');
  const callerTwoProfile = doc(callerTwo, 'callProfiles/caller-two');
  await assertSucceeds(setDoc(callerOneProfile, {
    uid: 'caller-one', name: 'Caller One', about: '', photoUrl: '', status: 'active',
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));
  await assertSucceeds(setDoc(callerTwoProfile, {
    uid: 'caller-two', name: 'Caller Two', about: '', photoUrl: '', status: 'active',
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));
  // Avatar storage paths must stay under the profile owner's private folder.
  await assertSucceeds(updateDoc(callerTwoProfile, {
    photoPath: 'callProfilePhotos/caller-two/1730000000000.jpg', updatedAt: serverTimestamp()
  }));
  await assertFails(updateDoc(callerTwoProfile, {
    photoPath: 'callProfilePhotos/caller-one/1730000000001.jpg', updatedAt: serverTimestamp()
  }));
  await assertSucceeds(updateDoc(callerTwoProfile, { photoPath: '', updatedAt: serverTimestamp() }));
  await assertFails(setDoc(doc(stranger, 'callProfiles/unverified-profile'), {
    uid: 'unverified-profile', name: 'No Phone', about: '', photoUrl: '', status: 'active',
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));

  // Incoming-call push tokens are private to their owner and removable by that owner.
  const callPushToken = doc(callerOne, 'callChatNotificationTokens/caller-one-device');
  await assertSucceeds(setDoc(callPushToken, {
    uid: 'caller-one', token: 'x'.repeat(80), updatedAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(callPushToken));
  await assertFails(getDoc(doc(callerTwo, 'callChatNotificationTokens/caller-one-device')));
  await assertSucceeds(updateDoc(callPushToken, { updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(callerTwo, 'callChatNotificationTokens/caller-one-device'), {
    updatedAt: serverTimestamp()
  }));
  await assertFails(updateDoc(callPushToken, { token: 'z'.repeat(80), updatedAt: serverTimestamp() }));
  await assertFails(setDoc(doc(callerTwo, 'callChatNotificationTokens/forged-owner'), {
    uid: 'caller-one', token: 'y'.repeat(80), updatedAt: serverTimestamp()
  }));
  await assertSucceeds(deleteDoc(callPushToken));
  // RoGo Channels: handle is the unique document ID; followers require a real channel.
  const ownChannel = doc(callerOne, 'callChannels/rogo_updates');
  await assertSucceeds(setDoc(ownChannel, {
    ownerUid: 'caller-one', name: 'RoGo Updates', handle: 'rogo_updates', description: 'Official updates',
    imagePath: '', imageUrl: '', createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(callerOne, 'callChannels/not_the_handle'), {
    ownerUid: 'caller-one', name: 'Duplicate Handle', handle: 'rogo_updates', description: '',
    imagePath: '', imageUrl: '', createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(callerTwo, 'callChannels/missing_channel/followers/caller-two'), {
    uid: 'caller-two', createdAt: serverTimestamp()
  }));
  await assertSucceeds(setDoc(doc(callerTwo, 'callChannels/rogo_updates/followers/caller-two'), {
    uid: 'caller-two', createdAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(doc(callerOutsider, 'callChannels/rogo_updates')));
  await assertFails(setDoc(doc(callerOutsider, 'callChannels/rogo_updates/followers/caller-two'), {
    uid: 'caller-outsider', createdAt: serverTimestamp()
  }));
  await assertSucceeds(updateDoc(ownChannel, { name: 'RoGo News', updatedAt: serverTimestamp() }));
  await assertFails(deleteDoc(ownChannel)); // No client-side cascade delete; protect nested posts/followers.
  await assertFails(getDoc(doc(callerOne, 'callChannels/missing_channel/posts/orphan-post')));
  await assertFails(getDoc(doc(callerOne, 'callChannels/missing_channel/followers/orphan-follower')));
  await assertSucceeds(deleteDoc(doc(callerTwo, 'callChannels/rogo_updates/followers/caller-two')));

  await assertFails(updateDoc(doc(callerTwo, 'callChannels/rogo_updates'), { name: 'Hijacked', updatedAt: serverTimestamp() }));
  const channelPost = doc(callerOne, 'callChannels/rogo_updates/posts/post-one');
  await assertSucceeds(setDoc(channelPost, {
    ownerUid: 'caller-one', text: 'First channel post', createdAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(callerTwo, 'callChannels/rogo_updates/posts/forged-post'), {
    ownerUid: 'caller-two', text: 'Unauthorized post', createdAt: serverTimestamp()
  }));
  await assertFails(deleteDoc(doc(callerTwo, 'callChannels/rogo_updates/posts/post-one')));
  await assertSucceeds(deleteDoc(channelPost));
  await assertFails(updateDoc(ownChannel, { handle: 'changed_handle', updatedAt: serverTimestamp() }));

  const callRoom = doc(callerOne, 'chatRooms/caller-one_caller-two');
  await assertSucceeds(setDoc(callRoom, {
    participants: ['caller-one', 'caller-two'], updatedAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(callerOne, 'chatRooms/three-person-room'), {
    participants: ['caller-one', 'caller-two', 'caller-outsider'], updatedAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(callerOne, 'chatRooms/room-without-owner'), {
    participants: ['caller-two', 'caller-outsider'], updatedAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(doc(callerTwo, 'chatRooms/caller-one_caller-two')));
  await assertFails(getDoc(doc(callerOutsider, 'chatRooms/caller-one_caller-two')));
  const callMessage = doc(callerOne, 'chatRooms/caller-one_caller-two/messages/message-one');
  await assertSucceeds(setDoc(callMessage, {
    uid: 'caller-one', text: 'Hello from RoGo', createdAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(doc(callerTwo, 'chatRooms/caller-one_caller-two/messages/message-one')));
  await assertFails(updateDoc(callMessage, { text: 'Edited after sending' }));
  await assertFails(getDoc(doc(callerOutsider, 'chatRooms/caller-one_caller-two/messages/message-one')));
  // WebRTC call invitations and ICE candidates are visible only to the two approved, unblocked room members.
  const callSession = doc(callerOne, 'chatRooms/caller-one_caller-two/calls/call-one');
  await assertSucceeds(setDoc(callSession, {
    callerUid: 'caller-one', receiverUid: 'caller-two', type: 'audio', status: 'ringing',
    offer: { type: 'offer', sdp: 'v=0\\r\\no=- test offer' },
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(doc(callerTwo, 'chatRooms/caller-one_caller-two/calls/call-one')));
  await assertFails(getDoc(doc(callerOutsider, 'chatRooms/caller-one_caller-two/calls/call-one')));
  const callerIce = doc(callerOne, 'chatRooms/caller-one_caller-two/calls/call-one/callerCandidates/ice-one');
  await assertSucceeds(setDoc(callerIce, {
    uid: 'caller-one', candidate: 'candidate:1 1 UDP 1 127.0.0.1 9 typ host',
    sdpMid: '0', sdpMLineIndex: 0, createdAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(doc(callerTwo, 'chatRooms/caller-one_caller-two/calls/call-one/callerCandidates/ice-one')));
  await assertFails(setDoc(doc(callerOutsider, 'chatRooms/caller-one_caller-two/calls/call-one/callerCandidates/forged'), {
    uid: 'caller-one', candidate: 'forged', sdpMid: '0', sdpMLineIndex: 0, createdAt: serverTimestamp()
  }));
  const receiverIce = doc(callerTwo, 'chatRooms/caller-one_caller-two/calls/call-one/receiverCandidates/ice-two');
  await assertSucceeds(setDoc(receiverIce, {
    uid: 'caller-two', candidate: 'candidate:2 1 UDP 1 127.0.0.1 10 typ host',
    sdpMid: '0', sdpMLineIndex: 0, createdAt: serverTimestamp()
  }));
  await assertFails(updateDoc(callSession, {
    status: 'accepted', answer: { type: 'answer', sdp: 'v=0\\r\\no=- test answer' }, updatedAt: serverTimestamp()
  }));
  const receiverCall = doc(callerTwo, 'chatRooms/caller-one_caller-two/calls/call-one');
  await assertSucceeds(updateDoc(receiverCall, {
    status: 'accepted', answer: { type: 'answer', sdp: 'v=0\\r\\no=- test answer' }, updatedAt: serverTimestamp()
  }));
  await assertSucceeds(updateDoc(callSession, { status: 'ended', updatedAt: serverTimestamp() }));
  await assertFails(setDoc(doc(callerOne, 'chatRooms/caller-one_caller-two/calls/invalid-call'), {
    callerUid: 'caller-one', receiverUid: 'caller-outsider', type: 'video', status: 'ringing',
    offer: { type: 'offer', sdp: 'v=0\\r\\no=- test offer' },
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(callerOne, 'chatRooms/caller-one_caller-two/calls/bad-sdp'), {
    callerUid: 'caller-one', receiverUid: 'caller-two', type: 'audio', status: 'ringing',
    offer: { type: 'answer', sdp: 'bad type' },
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(callerOutsider, 'chatRooms/caller-one_caller-two/calls/forged-call'), {
    callerUid: 'caller-outsider', receiverUid: 'caller-two', type: 'audio', status: 'ringing',
    offer: { type: 'offer', sdp: 'v=0\\r\\no=- test offer' },
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(callerOutsider, 'chatRooms/caller-one_caller-two/messages/forged-message'), {
    uid: 'caller-one', text: 'Forged sender', createdAt: serverTimestamp()
  }));
  await assertSucceeds(setDoc(doc(callerOne, 'userBlocks/caller-one_caller-two'), {
    owner: 'caller-one', blocked: 'caller-two', createdAt: serverTimestamp()
  }));
  await assertFails(getDoc(doc(callerTwo, 'chatRooms/caller-one_caller-two')));
  await assertFails(setDoc(doc(callerTwo, 'chatRooms/caller-one_caller-two/messages/after-block'), {
    uid: 'caller-two', text: 'Message after block', createdAt: serverTimestamp()
  }));

  // Group chats are readable/writable only by listed members; membership is immutable after creation.
  const groupRoom = doc(callerOne, 'groupChats/family-group');
  await assertSucceeds(setDoc(groupRoom, {
    ownerUid: 'caller-one', name: 'Family Group', memberUids: ['caller-one', 'caller-two'],
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(doc(callerTwo, 'groupChats/family-group')));
  await assertSucceeds(updateDoc(groupRoom, { name: 'Updated Family Group', updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(callerTwo, 'groupChats/family-group'), { name: 'Hijacked Group Name', updatedAt: serverTimestamp() }));
  await assertFails(getDoc(doc(callerOutsider, 'groupChats/family-group')));
  const groupMessage = doc(callerOne, 'groupChats/family-group/messages/hello');
  await assertSucceeds(setDoc(groupMessage, {
    uid: 'caller-one', text: 'Hello group', createdAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(doc(callerTwo, 'groupChats/family-group/messages/hello')));
  await assertFails(getDoc(doc(callerOutsider, 'groupChats/family-group/messages/hello')));
  await assertFails(setDoc(doc(callerOutsider, 'groupChats/family-group/messages/forged'), {
    uid: 'caller-one', text: 'Forged sender', createdAt: serverTimestamp()
  }));
  await assertSucceeds(updateDoc(groupRoom, { memberUids: ['caller-one', 'caller-outsider'], updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(callerTwo, 'groupChats/family-group'), { memberUids: ['caller-one', 'caller-two', 'caller-outsider'], updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(groupMessage, { text: 'Edited group message' }));
  await assertFails(setDoc(doc(callerOne, 'groupChats/no-owner-membership'), {
    ownerUid: 'caller-one', name: 'Invalid Group', memberUids: ['caller-two', 'caller-outsider'],
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(callerOne, 'groupChats/too-many-members'), {
    ownerUid: 'caller-one', name: 'Invalid Group', memberUids: Array.from({length:21},(_,i)=>'member-'+i).concat('caller-one'),
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));

  // Native RoGo video uploads remain private until upload completion and admin approval.
  const nativeVideo = {
    uid: 'pending-owner', title: 'Test RoGo upload', caption: 'Short test clip',
    status: 'pending', createdAt: new Date(), videoType: 'upload', format: 'short',
    category: 'education', aiGenerated: false, aiVoice: false, aiEdited: false, aiThumbnail: false,
    uploadState: 'pending', storagePath: 'videoUploads/native-test/clip.mp4',
    contentType: 'video/mp4', sizeBytes: 1024
  };
  await assertSucceeds(setDoc(doc(owner, 'videoPosts/native-test'), nativeVideo));
  await assertFails(setDoc(doc(owner, 'videoPosts/bad-category'), { ...nativeVideo, category: 'fake-category' }));
  await assertFails(setDoc(doc(owner, 'videoPosts/bad-ai-flag'), { ...nativeVideo, aiGenerated: 'yes' }));
  await assertSucceeds(getDoc(doc(owner, 'videoPosts/native-test')));
  await assertFails(getDoc(doc(stranger, 'videoPosts/native-test')));
  await assertFails(updateDoc(doc(owner, 'videoPosts/native-test'), { status: 'approved' }));
  await assertSucceeds(updateDoc(doc(owner, 'videoPosts/native-test'), { uploadState: 'ready' }));
  await assertSucceeds(updateDoc(doc(admin, 'videoPosts/native-test'), {
    status: 'approved', reviewedAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(doc(stranger, 'videoPosts/native-test')));
  // Approved-video like documents are publicly countable, but each user controls only their own like.
  await assertSucceeds(setDoc(doc(stranger, 'videoPosts/native-test/likes/stranger'), {
    uid: 'stranger', createdAt: serverTimestamp()
  }));
  await assertSucceeds(getDocs(collection(owner, 'videoPosts/native-test/likes')));
  await assertFails(setDoc(doc(owner, 'videoPosts/native-test/likes/forged'), {
    uid: 'stranger', createdAt: serverTimestamp()
  }));
  await assertSucceeds(deleteDoc(doc(stranger, 'videoPosts/native-test/likes/stranger')));
  await assertFails(deleteDoc(doc(owner, 'videoPosts/native-test/likes/stranger')));
  // Creator channel and subscriber ownership checks.
  await assertSucceeds(setDoc(doc(owner, 'videoChannels/pending-owner'), {
    uid: 'pending-owner', channelName: 'My RoGo Channel', handle: 'rogo_creator',
    description: 'Creator channel', createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(owner, 'videoChannels/other-user'), {
    uid: 'pending-owner', channelName: 'Fake Channel', handle: 'fake_channel',
    description: '', createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));
  await assertSucceeds(setDoc(doc(stranger, 'videoChannels/pending-owner/subscribers/stranger'), {
    uid: 'stranger', createdAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(owner, 'videoChannels/pending-owner/subscribers/stranger'), {
    uid: 'pending-owner', createdAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(doc(stranger, 'videoChannels/pending-owner')));
  await assertSucceeds(getDoc(doc(stranger, 'videoChannels/pending-owner/subscribers/stranger')));
  await assertFails(setDoc(doc(owner, 'videoChannels/pending-owner/subscribers/forged-subscriber'), {
    uid: 'stranger', createdAt: serverTimestamp()
  }));
  await assertFails(updateDoc(doc(stranger, 'videoChannels/pending-owner/subscribers/stranger'), {
    uid: 'pending-owner'
  }));
  await assertSucceeds(deleteDoc(doc(stranger, 'videoChannels/pending-owner/subscribers/stranger')));
  await assertFails(deleteDoc(doc(owner, 'videoChannels/pending-owner/subscribers/stranger')));
  await assertFails(setDoc(doc(owner, 'videoPosts/external-link'), {
    uid: 'pending-owner', title: 'External link', videoUrl: 'https://youtu.be/abcdefg',
    caption: '', status: 'pending', createdAt: serverTimestamp()
  }));


  await assertSucceeds(getDoc(doc(owner, 'profiles/pending-owner')));
  await assertFails(getDoc(doc(stranger, 'profiles/pending-owner')));
  await assertFails(getDoc(doc(anonymous, 'profiles/pending-owner')));
  await assertSucceeds(getDoc(doc(stranger, 'profiles/approved-user')));
  await assertSucceeds(getDoc(doc(anonymous, 'profiles/approved-user')));
  await assertSucceeds(getDocs(query(collection(stranger, 'profiles'), where('status', '==', 'approved'), orderBy('createdAt', 'desc'))));
  let cursor = null;
  const pagedIds = [];
  while (true) {
    const pageConstraints = [
      where('status', '==', 'approved'),
      orderBy('createdAt', 'desc')
    ];
    if (cursor) pageConstraints.push(startAfter(cursor));
    pageConstraints.push(limit(7));
    const page = await getDocs(query(collection(stranger, 'profiles'), ...pageConstraints));
    pagedIds.push(...page.docs.map(item => item.id));
    if (page.size < 7) break;
    cursor = page.docs[page.docs.length - 1];
  }
  if (pagedIds.length !== 25 || new Set(pagedIds).size !== 25) {
    throw new Error('Approved profile pagination returned missing or duplicate documents.');
  }
  if (pagedIds[0] !== 'approved-page-23' || pagedIds[pagedIds.length - 1] !== 'approved-user') {
    throw new Error('Approved profile pagination order is not stable by createdAt descending.');
  }
  await assertFails(getDocs(collection(stranger, 'profiles')));
  await assertSucceeds(getDoc(doc(owner, 'blueTickApplications/private-blue-tick')));
  await assertFails(getDoc(doc(stranger, 'blueTickApplications/private-blue-tick')));
  await assertFails(getDoc(doc(anonymous, 'blueTickApplications/private-blue-tick')));
  await assertSucceeds(getDoc(doc(owner, 'reports/private-report')));
  await assertFails(getDoc(doc(stranger, 'reports/private-report')));
  await assertFails(getDoc(doc(anonymous, 'reports/private-report')));
  const reportRef = doc(owner, 'reports/owner-created-report');
  await assertSucceeds(setDoc(reportRef, {
    uid: 'pending-owner', module: 'general', subject: 'Profile issue',
    message: 'detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail', status: 'open', adminReply: '',
    createdAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(doc(admin, 'reports/owner-created-report')));
  await assertFails(setDoc(doc(owner, 'reports/too-short-report'), { uid: 'pending-owner', module: 'general', subject: 'Short report', message: 'Only five words are here today', status: 'open', adminReply: '', createdAt: serverTimestamp() }));
  await assertFails(getDoc(doc(stranger, 'reports/owner-created-report')));
  await assertFails(updateDoc(reportRef, { status: 'resolved' }));
  await assertFails(setDoc(doc(owner, 'reports/invalid-module-report'), {
    uid: 'pending-owner', module: 'registration', subject: 'Help',
    message: 'detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail detail', status: 'open', adminReply: '',
    createdAt: serverTimestamp()
  }));
  await assertSucceeds(updateDoc(doc(admin, 'reports/owner-created-report'), {
    status: 'in_progress', adminReply: 'We are reviewing your report.'
  }));
  await assertFails(updateDoc(doc(stranger, 'reports/owner-created-report'), {
    status: 'resolved', adminReply: 'Unauthorized'
  }));
  await assertFails(updateDoc(doc(owner, 'reports/owner-created-report'), {
    adminReply: 'Self-approved'
  }));
  await assertFails((await import('firebase/firestore')).deleteDoc(doc(owner, 'reports/owner-created-report')));

  // Rishta registration reports use a one-tap category and allow up to 150 words.
  await assertSucceeds(setDoc(doc(owner, 'reports/rishta-registration-report'), {
    uid: 'pending-owner', module: 'rishta', stage: 'registration', category: 'رجسٹریشن مسئلہ',
    subject: 'رجسٹریشن مسئلہ', message: '', status: 'open', adminReply: '', createdAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(owner, 'reports/rishta-registration-no-category'), {
    uid: 'pending-owner', module: 'rishta', stage: 'registration',
    subject: 'رجسٹریشن مسئلہ', message: '', status: 'open', adminReply: '', createdAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(owner, 'reports/rishta-registration-too-long'), {
    uid: 'pending-owner', module: 'rishta', stage: 'registration', category: 'رجسٹریشن مسئلہ',
    subject: 'رجسٹریشن مسئلہ', message: Array(151).fill('لفظ').join(' '), status: 'open', adminReply: '', createdAt: serverTimestamp()
  }));

  // New caste/adda/village suggestions are private until admin review.
  const casteSuggestion = doc(owner, 'lookupSuggestions/caste-suggestion');
  await assertSucceeds(setDoc(casteSuggestion, {
    kind: 'castes', value: 'نئی برادری', normalized: 'نئی برادری', uid: 'pending-owner',
    status: 'pending', createdAt: serverTimestamp()
  }));
  await assertFails(getDoc(doc(stranger, 'lookupSuggestions/caste-suggestion')));
  await assertSucceeds(getDoc(doc(admin, 'lookupSuggestions/caste-suggestion')));
  await assertSucceeds(updateDoc(doc(admin, 'lookupSuggestions/caste-suggestion'), {
    status: 'approved', reviewedAt: serverTimestamp()
  }));
  await assertSucceeds(setDoc(doc(admin, 'lookupOptions/castes/items/new-caste'), {
    value: 'نئی برادری', normalized: 'نئی برادری', createdAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(doc(stranger, 'lookupOptions/castes/items/new-caste')));

  const addaSuggestion = doc(owner, 'lookupSuggestions/adda-suggestion');
  await assertSucceeds(setDoc(addaSuggestion, {
    kind: 'addas', value: 'نیا اڈا', normalized: 'نیا اڈا', uid: 'pending-owner',
    district: 'وہاڑی', city: 'بورےوالا', status: 'pending', createdAt: serverTimestamp()
  }));
  await assertFails(updateDoc(addaSuggestion, { status: 'approved', reviewedAt: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(admin, 'lookupSuggestions/adda-suggestion'), {
    status: 'approved', reviewedAt: serverTimestamp()
  }));
  await assertSucceeds(setDoc(doc(admin, 'lookupOptions/addas/items/new-adda'), {
    value: 'نیا اڈا', normalized: 'نیا اڈا', district: 'وہاڑی', city: 'بورےوالا', createdAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(doc(stranger, 'lookupOptions/addas/items/new-adda')));

  const villageSuggestion = doc(owner, 'lookupSuggestions/village-suggestion');
  await assertSucceeds(setDoc(villageSuggestion, {
    kind: 'villages', value: 'نیا چک', normalized: 'نیا چک', uid: 'pending-owner',
    district: 'وہاڑی', city: 'بورےوالا', adda: 'نیا اڈا', status: 'pending', createdAt: serverTimestamp()
  }));
  await assertSucceeds(updateDoc(doc(admin, 'lookupSuggestions/village-suggestion'), {
    status: 'rejected', reviewedAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(owner, 'lookupOptions/villages/items/owner-forged-village'), {
    value: 'خود سے شامل کیا ہوا چک', normalized: 'خود سے شامل کیا ہوا چک', createdAt: serverTimestamp()
  }));

  await assertSucceeds(setDoc(doc(owner, 'lookupOptions/professions/items/new-profession'), {
    value: 'نیا پیشہ', normalized: 'نیا پیشہ', createdAt: serverTimestamp()
  }));
  await assertFails(updateDoc(doc(owner, 'lookupOptions/professions/items/new-profession'), {
    value: 'بدلا ہوا پیشہ'
  }));


  await assertSucceeds(updateDoc(doc(owner, 'profiles/pending-owner'), {
    name: 'Updated Name', province: 'Punjab', adda: 'Adda Example', chak: 'Chak 140 EB North'
  }));
  await assertFails(updateDoc(doc(owner, 'profiles/pending-owner'), { status: 'approved' }));
  await assertFails(updateDoc(doc(owner, 'profiles/pending-owner'), { creatorVerified: true, creatorVerifiedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(owner, 'profiles/pending-owner'), { uid: 'stranger' }));
  await assertFails(updateDoc(doc(owner, 'profiles/pending-owner'), { createdAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(stranger, 'profiles/pending-owner'), { name: 'Hijack' }));
  await assertFails(updateDoc(doc(owner, 'profiles/approved-user'), { name: 'Edit approved' }));

  const newOwner = testEnv.authenticatedContext('new-owner').firestore();
  await assertSucceeds(setDoc(doc(newOwner, 'profiles/new-owner'), profile('new-owner', {
    name: 'New Pending Profile'
  })));
  await assertFails(setDoc(doc(stranger, 'profiles/stranger'), profile('someone-else')));
  await assertFails(setDoc(doc(owner, 'profiles/invalid-age'), profile('invalid-age', { age: 17 })));
  await assertFails(setDoc(doc(owner, 'profiles/legacy-photo-url'), profile('legacy-photo-url', { photoUrl: 'https://example.test/profile.jpg' })));
  await testEnv.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'profiles/legacy-photo-owner'), profile('legacy-photo-owner', { photoUrl: 'https://example.test/old.jpg' }));
  });
  await assertSucceeds(updateDoc(doc(testEnv.authenticatedContext('legacy-photo-owner').firestore(), 'profiles/legacy-photo-owner'), { name: 'Legacy profile updated without photo field access' }));
  await assertFails(updateDoc(doc(testEnv.authenticatedContext('legacy-photo-owner').firestore(), 'profiles/legacy-photo-owner'), { photoUrl: 'https://example.test/new.jpg' }));
  const noPhotoProfile = profile('no-photo-owner', { adda: 'Adda Example' });
  await assertSucceeds(setDoc(doc(testEnv.authenticatedContext('no-photo-owner').firestore(), 'profiles/no-photo-owner'), noPhotoProfile));

  await assertSucceeds(getDoc(doc(admin, 'profiles/pending-owner')));
  await assertSucceeds(updateDoc(doc(admin, 'profiles/pending-owner'), { status: 'approved' }));
  await assertSucceeds(updateDoc(doc(admin, 'profiles/approved-user'), { creatorVerified: true, creatorVerifiedAt: serverTimestamp() }));
  const verifiedPublicProfile = await getDoc(doc(stranger, 'profiles/approved-user'));
  if (verifiedPublicProfile.data()?.creatorVerified !== true) throw new Error('Admin-approved verified badge was not visible on the public profile.');
  await assertSucceeds(getDoc(doc(stranger, 'profiles/pending-owner')));

  await assertFails(setDoc(doc(owner, 'earningWithdrawals/unsafe-request'), {
    uid: 'pending-owner', amount: 100, method: 'Bank Transfer',
    account: 'PK00TEST', status: 'pending', createdAt: serverTimestamp()
  }));

  const depositBatch = writeBatch(owner);
  depositBatch.set(doc(owner, 'depositTransactionClaims/testtxn1234'), {
    uid: 'pending-owner', depositId: 'deposit-valid', createdAt: serverTimestamp()
  });
  depositBatch.set(doc(owner, 'depositRequests/deposit-valid'), {
    uid: 'pending-owner', trackingId: 'RGO-TEST-123456', name: 'Test User',
    phone: '03001234567', amount: 500, method: 'JazzCash', transactionId: 'TEST-TXN-1234',
    txnKey: 'testtxn1234', screenshotData: '', status: 'pending', createdAt: serverTimestamp()
  });
  await assertFails(depositBatch.commit());
  await assertFails(setDoc(doc(owner, 'depositTransactionClaims/standalone123'), {
    uid: 'pending-owner', depositId: 'deposit-standalone', createdAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(owner, 'depositRequests/standalone'), {
    uid: 'pending-owner', trackingId: 'RGO-TEST-654321', name: 'Test User',
    phone: '03001234567', amount: 500, method: 'JazzCash', transactionId: 'TEST-TXN-5678',
    txnKey: 'standalone123', screenshotData: '', status: 'pending', createdAt: serverTimestamp()
  }));


  await testEnv.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'profiles/chat-sender'), profile('chat-sender', { status: 'approved' }));
    await setDoc(doc(context.firestore(), 'profiles/chat-recipient'), profile('chat-recipient', { status: 'approved' }));
  });

  const sender = testEnv.authenticatedContext('chat-sender').firestore();
  const recipient = testEnv.authenticatedContext('chat-recipient').firestore();
  const chatRoomId = 'chat-recipient_chat-sender';
  await assertSucceeds(setDoc(doc(sender, 'chatRooms/' + chatRoomId), {
    participants: ['chat-recipient', 'chat-sender'], updatedAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(doc(recipient, 'chatRooms/' + chatRoomId)));
  await assertFails(getDoc(doc(stranger, 'chatRooms/' + chatRoomId)));
  await assertSucceeds(setDoc(doc(sender, 'chatRooms/' + chatRoomId + '/messages/message-1'), {
    uid: 'chat-sender', text: 'Hello RoGo', createdAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(stranger, 'chatRooms/' + chatRoomId + '/messages/forbidden'), {
    uid: 'stranger', text: 'Unauthorized', createdAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(doc(sender, 'chatRooms/' + chatRoomId + '/messages/message-1')));
  await assertSucceeds(getDoc(doc(recipient, 'chatRooms/' + chatRoomId + '/messages/message-1')));
  await assertFails(getDoc(doc(stranger, 'chatRooms/' + chatRoomId + '/messages/message-1')));
  await assertFails(getDoc(doc(admin, 'chatRooms/' + chatRoomId)));
  await assertFails(getDoc(doc(admin, 'chatRooms/' + chatRoomId + '/messages/message-1')));
  await assertFails(updateDoc(doc(sender, 'chatRooms/' + chatRoomId), {
    participants: ['chat-sender', 'stranger']
  }));
  await assertFails(updateDoc(doc(sender, 'chatRooms/' + chatRoomId + '/messages/message-1'), {
    text: 'Edited after sending'
  }));
  await assertSucceeds((await import('firebase/firestore')).deleteDoc(doc(sender, 'chatRooms/' + chatRoomId + '/messages/message-1')));

  await assertFails(setDoc(doc(sender, 'chatRooms/new-owner_chat-sender'), {
    participants: ['chat-sender', 'new-owner'], updatedAt: serverTimestamp()
  }));
  await assertSucceeds(setDoc(doc(sender, 'userBlocks/chat-sender_chat-recipient'), {
    owner: 'chat-sender', blocked: 'chat-recipient', createdAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(doc(sender, 'userBlocks/chat-sender_chat-recipient')));
  await assertFails(getDoc(doc(recipient, 'userBlocks/chat-sender_chat-recipient')));
  await assertFails(getDoc(doc(stranger, 'userBlocks/chat-sender_chat-recipient')));
  await assertFails(getDoc(doc(recipient, 'chatRooms/' + chatRoomId)));
  await assertFails(getDoc(doc(recipient, 'chatRooms/' + chatRoomId + '/messages/message-1')));
  await assertFails(setDoc(doc(recipient, 'chatRooms/' + chatRoomId + '/messages/blocked-message'), {
    uid: 'chat-recipient', text: 'Blocked message', createdAt: serverTimestamp()
  }));

  const callUser = testEnv.authenticatedContext('phone-user', { phone_number: '+923001234567' }).firestore();
  const otherCallUser = testEnv.authenticatedContext('phone-friend', { phone_number: '+923009876543' }).firestore();
  const noPhoneUser = testEnv.authenticatedContext('no-phone-user').firestore();
  const callProfile = { uid: 'phone-user', name: 'Phone User', about: '', photoUrl: '', status: 'active', createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
  await assertSucceeds(setDoc(doc(callUser, 'callProfiles/phone-user'), callProfile));
  await assertSucceeds(getDoc(doc(otherCallUser, 'callProfiles/phone-user')));
  await assertFails(setDoc(doc(noPhoneUser, 'callProfiles/no-phone-user'), { ...callProfile, uid: 'no-phone-user' }));
  await assertFails(setDoc(doc(callUser, 'callProfiles/phone-user-extra'), { ...callProfile, uid: 'phone-user-extra' }));
  await assertFails(updateDoc(doc(callUser, 'callProfiles/phone-user'), { status: 'suspended', updatedAt: serverTimestamp() }));
  await assertSucceeds(setDoc(doc(otherCallUser, 'callProfiles/phone-friend'), { ...callProfile, uid: 'phone-friend', name: 'Phone Friend' }));
  await assertSucceeds(setDoc(doc(callUser, 'chatRooms/phone-user_phone-friend'), { participants: ['phone-friend','phone-user'], updatedAt: serverTimestamp() }));
  await assertSucceeds(setDoc(doc(callUser, 'chatRooms/phone-user_phone-friend/messages/hello'), { uid: 'phone-user', text: 'Hello', createdAt: serverTimestamp() }));

  const inviter = testEnv.authenticatedContext('approved-user').firestore();
  const referred = testEnv.authenticatedContext('referred-user').firestore();
  await assertSucceeds(setDoc(doc(referred, 'referrals/referred-user'), {
    uid: 'referred-user', inviterUid: 'approved-user', status: 'joined', joinedAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(doc(inviter, 'referrals/referred-user')));
  await assertFails(getDoc(doc(stranger, 'referrals/referred-user')));
  await assertFails(setDoc(doc(referred, 'referrals/referred-user-2'), {
    uid: 'referred-user', inviterUid: 'referred-user', status: 'joined', joinedAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(referred, 'referrals/referred-user'), {
    uid: 'referred-user', inviterUid: 'not-a-real-user', status: 'joined', joinedAt: serverTimestamp()
  }));

  // Ad campaign requests capture advertiser identity and selected placements, but stay private and pending until admin review.
  const adRequest = {
    uid: 'pending-owner', type: 'ad', planId: 'test-ad-plan', planName: 'Starter Ad',
    days: 7, price: 500, reach: 500, follow: false, details: 'A genuine local business advertisement',
    media: [], advertiserName: 'Test Shop', advertiserCountry: 'Pakistan', websiteUrl: 'https://example.test',
    placements: ['profileFeed','videoPreRoll'], targetApps: ['video','rishta'],
    status: 'pending', createdAt: serverTimestamp()
  };
  await testEnv.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'promotionPlans/test-ad-plan'), {
      name: 'Starter Ad', kind: 'ad', days: 7, price: 500, reach: 500,
      follow: false, active: true, createdAt: new Date()
    });
  });
  await assertSucceeds(setDoc(doc(owner, 'promotionRequests/ad-campaign-valid'), adRequest));
  await assertFails(setDoc(doc(owner, 'promotionRequests/ad-campaign-bad-placement'), {
    ...adRequest, placements: ['fake-placement']
  }));
  await assertFails(setDoc(doc(owner, 'promotionRequests/ad-campaign-no-brand'), {
    ...adRequest, advertiserName: ''
  }));
  await assertFails(getDoc(doc(stranger, 'promotionRequests/ad-campaign-valid')));
  await assertSucceeds(getDoc(doc(admin, 'promotionRequests/ad-campaign-valid')));

  // Published promotional cards are a sanitized public projection; private request records stay private.
  await assertSucceeds(setDoc(doc(admin, 'publicPromotions/public-ad-test'), {
    type: 'ad', details: 'Public approved ad', planName: 'Starter Ad', advertiserName: 'Test Shop',
    media: [], placements: ['profileFeed','videoPreRoll'], targetApps: ['video','rishta'],
    status: 'active', publishedAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(doc(anonymous, 'publicPromotions/public-ad-test')));
  await assertSucceeds(getDoc(doc(stranger, 'publicPromotions/public-ad-test')));
  await assertFails(setDoc(doc(owner, 'publicPromotions/user-fake-ad'), {
    type: 'ad', details: 'Fake ad', planName: 'Free', advertiserName: 'Fake',
    media: [], placements: ['profileFeed'], targetApps: ['video'],
    status: 'active', publishedAt: serverTimestamp()
  }));
  const tutorial = {
    scope: 'registration', category: 'Account setup', title: 'Create an account',
    description: 'Registration walkthrough', youtubeUrl: '', active: true,
    sortOrder: 1, createdAt: new Date(), updatedAt: new Date()
  };
  await assertSucceeds(setDoc(doc(admin, 'tutorialVideos/registration-guide'), tutorial));
  await assertSucceeds(getDoc(doc(anonymous, 'tutorialVideos/registration-guide')));
  await assertSucceeds(getDoc(doc(stranger, 'tutorialVideos/registration-guide')));
  await assertFails(setDoc(doc(stranger, 'tutorialVideos/unauthorized-guide'), tutorial));
  await assertFails(updateDoc(doc(stranger, 'tutorialVideos/registration-guide'), { title: 'Changed' }));
  await assertFails(setDoc(doc(admin, 'tutorialVideos/invalid-scope'), { ...tutorial, scope: 'unknown' }));
  await assertFails(setDoc(doc(admin, 'tutorialVideos/unsafe-link'), { ...tutorial, youtubeUrl: 'javascript:alert(1)' }));
  await assertSucceeds(setDoc(doc(admin, 'tutorialVideos/hidden-guide'), { ...tutorial, active: false }));
  await assertFails(getDoc(doc(anonymous, 'tutorialVideos/hidden-guide')));

  // RoGo Video personal library entries are private and can only reference approved native uploads.
  await testEnv.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'videoPosts/library-video'), {
      uid: 'approved-user', title: 'Library test video', status: 'approved',
      videoType: 'upload', uploadState: 'ready'
    });
    await setDoc(doc(context.firestore(), 'videoPosts/pending-library-video'), {
      uid: 'approved-user', title: 'Pending test video', status: 'pending',
      videoType: 'upload', uploadState: 'pending'
    });
  });
  await assertSucceeds(setDoc(doc(owner, 'videoLibraries/pending-owner/watchHistory/library-video'), {
    postId: 'library-video', title: 'Library test video', ownerUid: 'approved-user', watchedAt: serverTimestamp()
  }));
  await assertSucceeds(setDoc(doc(owner, 'videoLibraries/pending-owner/watchLater/library-video'), {
    postId: 'library-video', title: 'Library test video', ownerUid: 'approved-user', savedAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(doc(owner, 'videoLibraries/pending-owner/watchHistory/library-video')));
  await assertFails(getDoc(doc(stranger, 'videoLibraries/pending-owner/watchHistory/library-video')));
  await assertFails(setDoc(doc(stranger, 'videoLibraries/pending-owner/watchLater/library-video'), {
    postId: 'library-video', title: 'Library test video', ownerUid: 'approved-user', savedAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(owner, 'videoLibraries/pending-owner/watchLater/pending-library-video'), {
    postId: 'pending-library-video', title: 'Pending test video', ownerUid: 'approved-user', savedAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(owner, 'videoLibraries/pending-owner/watchHistory/fake-video'), {
    postId: 'fake-video', title: 'Fake video', ownerUid: 'approved-user', watchedAt: serverTimestamp()
  }));
  await assertSucceeds(deleteDoc(doc(owner, 'videoLibraries/pending-owner/watchLater/library-video')));
  await assertFails(deleteDoc(doc(stranger, 'videoLibraries/pending-owner/watchHistory/library-video')));

  // Private RoGo Video playlists: only their owner can manage them.
  await assertSucceeds(setDoc(doc(owner, 'videoLibraries/pending-owner/playlists/my-favorites'), {
    playlistId: 'my-favorites', title: 'My Favorites', visibility: 'private',
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(doc(owner, 'videoLibraries/pending-owner/playlists/my-favorites')));
  await assertFails(getDoc(doc(stranger, 'videoLibraries/pending-owner/playlists/my-favorites')));
  await assertFails(setDoc(doc(stranger, 'videoLibraries/pending-owner/playlists/other'), {
    playlistId: 'other', title: 'Other', visibility: 'private',
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(owner, 'videoLibraries/pending-owner/playlists/public-list'), {
    playlistId: 'public-list', title: 'Public', visibility: 'public',
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));
  await assertSucceeds(setDoc(doc(owner, 'videoLibraries/pending-owner/playlists/my-favorites/items/library-video'), {
    postId: 'library-video', title: 'Library test video', ownerUid: 'approved-user', addedAt: serverTimestamp()
  }));
  await assertSucceeds(getDoc(doc(owner, 'videoLibraries/pending-owner/playlists/my-favorites/items/library-video')));
  await assertFails(getDoc(doc(stranger, 'videoLibraries/pending-owner/playlists/my-favorites/items/library-video')));
  await assertFails(setDoc(doc(owner, 'videoLibraries/pending-owner/playlists/my-favorites/items/pending-library-video'), {
    postId: 'pending-library-video', title: 'Pending test video', ownerUid: 'approved-user', addedAt: serverTimestamp()
  }));
  await assertFails(setDoc(doc(stranger, 'videoLibraries/pending-owner/playlists/my-favorites/items/library-video'), {
    postId: 'library-video', title: 'Library test video', ownerUid: 'approved-user', addedAt: serverTimestamp()
  }));
  await assertSucceeds(deleteDoc(doc(owner, 'videoLibraries/pending-owner/playlists/my-favorites/items/library-video')));
  await assertSucceeds(deleteDoc(doc(owner, 'videoLibraries/pending-owner/playlists/my-favorites')));
  console.log('PASS: profile privacy and pagination, owner edits and validation, admin review, private report creation and replies, deposit claim uniqueness, chat participant privacy and blocking, approved-profile chat access, referral attribution, and tutorial visibility rules.');
} finally {
  await testEnv.cleanup();
}
