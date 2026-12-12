import { readFile } from 'node:fs/promises';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds
} from '@firebase/rules-unit-testing';
import { ref, uploadBytes, getBytes, deleteObject } from 'firebase/storage';
import { doc, setDoc } from 'firebase/firestore';

const projectId = 'demo-rogo-rules';
const rules = await readFile(new URL('../storage.rules', import.meta.url), 'utf8');
const firestoreRules = await readFile(new URL('../firestore.rules', import.meta.url), 'utf8');
const testEnv = await initializeTestEnvironment({
  projectId,
  storage: { rules, host: '127.0.0.1', port: 9199 },
  firestore: { rules: firestoreRules, host: '127.0.0.1', port: 8080 }
});

const image = (text = 'safe image') => new Blob([text], { type: 'image/png' });

try {
  const owner = testEnv.authenticatedContext('media-owner').storage();
  const stranger = testEnv.authenticatedContext('stranger').storage();
  const admin = testEnv.authenticatedContext('admin', {
    email: 'creationsm786@gmail.com', email_verified: true
  }).storage();
  const unverifiedAdmin = testEnv.authenticatedContext('unverified-admin', { email: 'creationsm786@gmail.com', email_verified: false }).storage();
  const anonymous = testEnv.unauthenticatedContext().storage();

  await testEnv.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    for (const uid of ['media-public-owner', 'media-selected-owner', 'media-private-owner']) {
      await setDoc(doc(db, 'profiles/' + uid), { uid, status: 'approved' });
    }
    await setDoc(doc(db, 'rishtaMediaSettings/media-public-owner'), {
      uid: 'media-public-owner', visibility: 'public', selectedViewerUids: [],
      photoPath: 'rishtaMedia/media-public-owner/photo.png', videoPath: '', updatedAt: new Date()
    });
    await setDoc(doc(db, 'rishtaMediaSettings/media-selected-owner'), {
      uid: 'media-selected-owner', visibility: 'selected', selectedViewerUids: ['stranger'],
      photoPath: 'rishtaMedia/media-selected-owner/photo.png', videoPath: '', updatedAt: new Date()
    });
    await setDoc(doc(db, 'rishtaMediaSettings/media-private-owner'), {
      uid: 'media-private-owner', visibility: 'private', selectedViewerUids: [],
      photoPath: 'rishtaMedia/media-private-owner/photo.png', videoPath: '', updatedAt: new Date()
    });
    await setDoc(doc(db, 'videoPosts/video-wrong-size'), {
      uid: 'media-owner', title: 'Test upload', caption: '', status: 'pending',
      createdAt: new Date(), videoType: 'upload', format: 'long', category: 'education',
      aiGenerated: false, aiVoice: false, aiEdited: false, aiThumbnail: false,
      uploadState: 'pending', storagePath: 'videoUploads/video-wrong-size/source.mp4',
      contentType: 'video/mp4', sizeBytes: 1023
    });
    await setDoc(doc(db, 'videoPosts/video-exact-size'), {
      uid: 'media-owner', title: 'Test upload', caption: '', status: 'pending',
      createdAt: new Date(), videoType: 'upload', format: 'long', category: 'education',
      aiGenerated: false, aiVoice: false, aiEdited: false, aiThumbnail: false,
      uploadState: 'pending', storagePath: 'videoUploads/video-exact-size/source.mp4',
      contentType: 'video/mp4', sizeBytes: 1024
    });
  });

  const videoBytes = new Blob([new Uint8Array(1024)], { type: 'video/mp4' });
  await assertSucceeds(uploadBytes(ref(owner, 'videoUploads/video-exact-size/source.mp4'), videoBytes));
  await assertFails(uploadBytes(ref(owner, 'videoUploads/video-wrong-size/source.mp4'), videoBytes));
  await assertFails(uploadBytes(ref(stranger, 'videoUploads/video-exact-size/stranger.mp4'), videoBytes));

  const publicMediaOwner = testEnv.authenticatedContext('media-public-owner').storage();
  const selectedMediaOwner = testEnv.authenticatedContext('media-selected-owner').storage();
  const privateMediaOwner = testEnv.authenticatedContext('media-private-owner').storage();
  const publicPhoto = ref(publicMediaOwner, 'rishtaMedia/media-public-owner/photo.png');
  const selectedPhoto = ref(selectedMediaOwner, 'rishtaMedia/media-selected-owner/photo.png');
  const privatePhoto = ref(privateMediaOwner, 'rishtaMedia/media-private-owner/photo.png');
  await assertSucceeds(uploadBytes(publicPhoto, image()));
  await assertSucceeds(getBytes(ref(anonymous, 'rishtaMedia/media-public-owner/photo.png')));
  await assertSucceeds(uploadBytes(selectedPhoto, image()));
  await assertSucceeds(getBytes(ref(stranger, 'rishtaMedia/media-selected-owner/photo.png')));
  await assertFails(getBytes(ref(anonymous, 'rishtaMedia/media-selected-owner/photo.png')));
  await assertSucceeds(uploadBytes(privatePhoto, image()));
  await assertFails(getBytes(ref(stranger, 'rishtaMedia/media-private-owner/photo.png')));
  await assertSucceeds(getBytes(privatePhoto));
  await assertFails(uploadBytes(ref(stranger, 'rishtaMedia/media-public-owner/stranger.png'), image()));
  await assertFails(uploadBytes(ref(publicMediaOwner, 'rishtaMedia/media-public-owner/oversized.png'),
    new Blob([new Uint8Array(5 * 1024 * 1024 + 1)], { type: 'image/png' })));

  const callPhoto = ref(owner, 'callProfilePhotos/media-owner/profile-1700000000000.jpg');\n  await assertSucceeds(uploadBytes(callPhoto, image()));\n  await assertSucceeds(getBytes(ref(stranger, 'callProfilePhotos/media-owner/profile-1700000000000.jpg')));\n  await assertFails(uploadBytes(ref(stranger, 'callProfilePhotos/media-owner/profile-1700000000001.jpg'), image()));\n  await assertFails(uploadBytes(ref(owner, 'callProfilePhotos/media-owner/profile-1700000000002.svg'), new Blob(['bad'], { type: 'image/svg+xml' })));\n  await assertFails(uploadBytes(ref(owner, 'callProfilePhotos/media-owner/profile-1700000000003.png'), new Blob([new Uint8Array(5 * 1024 * 1024 + 1)], { type: 'image/png' })));\n\n  const reportVideo = ref(owner, 'rishtaReportVideos/media-owner/report-123/evidence.mp4');
  const shortVideo = new Blob([new Uint8Array(1024)], { type: 'video/mp4' });
  await assertSucceeds(uploadBytes(reportVideo, shortVideo));
  await assertSucceeds(getBytes(reportVideo));
  await assertSucceeds(getBytes(ref(admin, 'rishtaReportVideos/media-owner/report-123/evidence.mp4')));
  await assertFails(getBytes(ref(unverifiedAdmin, 'rishtaReportVideos/media-owner/report-123/evidence.mp4')));
  await assertFails(getBytes(ref(stranger, 'rishtaReportVideos/media-owner/report-123/evidence.mp4')));
  await assertFails(uploadBytes(ref(owner, 'rishtaReportVideos/media-owner/report-124/evidence.txt'), new Blob(['bad'], { type: 'text/plain' })));
  await assertFails(uploadBytes(ref(owner, 'rishtaReportVideos/media-owner/report-125/evidence.mp4'), new Blob([new Uint8Array(20 * 1024 * 1024 + 1)], { type: 'video/mp4' })));
  const ownFile = ref(owner, 'promotionUploads/media-owner/banner.png');
  await assertSucceeds(uploadBytes(ownFile, image()));
  await assertSucceeds(getBytes(ownFile));
  await assertFails(getBytes(ref(stranger, 'promotionUploads/media-owner/banner.png')));
  await assertSucceeds(getBytes(ref(admin, 'promotionUploads/media-owner/banner.png')));
  await assertFails(getBytes(ref(unverifiedAdmin, 'promotionUploads/media-owner/banner.png')));
  await assertFails(getBytes(ref(anonymous, 'promotionUploads/media-owner/banner.png')));

  await assertFails(uploadBytes(
    ref(stranger, 'promotionUploads/media-owner/stranger.png'),
    image()
  ));
  await assertFails(uploadBytes(
    ref(owner, 'promotionUploads/media-owner/script.html'),
    new Blob(['not an image'], { type: 'text/html' })
  ));
  await assertFails(uploadBytes(
    ref(owner, 'promotionUploads/media-owner/oversized.png'),
    new Blob([new Uint8Array(20 * 1024 * 1024 + 1)], { type: 'image/png' })
  ));

  await assertFails(uploadBytes(ownFile, image('owner overwrite')));
  await assertFails(deleteObject(ownFile));

  await assertSucceeds(uploadBytes(
    ref(admin, 'promotionUploads/media-owner/banner.png'),
    image('admin replacement')
  ));
  await assertSucceeds(deleteObject(ref(admin, 'promotionUploads/media-owner/banner.png')));

  console.log('PASS: Storage owner paths, Rishta private/public/selected media visibility, report-video type and size limits, native video owner/path and declared-byte matching, content-type checks, and admin-only update/delete rules.');
} finally {
  await testEnv.cleanup();
}
