import { readFile } from 'node:fs/promises';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds
} from '@firebase/rules-unit-testing';
import { ref, uploadBytes, getBytes, deleteObject } from 'firebase/storage';

const projectId = 'demo-rogo-storage-rules';
const rules = await readFile(new URL('../storage.rules', import.meta.url), 'utf8');
const testEnv = await initializeTestEnvironment({
  projectId,
  storage: { rules, host: '127.0.0.1', port: 9199 }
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

  const reportVideo = ref(owner, 'rishtaReportVideos/media-owner/report-123/evidence.mp4');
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

  console.log('PASS: Storage owner paths, private reads, admin access, report-video type and size limits, content-type checks, and admin-only update/delete rules.');
} finally {
  await testEnv.cleanup();
}
