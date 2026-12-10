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
    email: 'creationsm786@gmail.com'
  }).storage();
  const anonymous = testEnv.unauthenticatedContext().storage();

  const ownFile = ref(owner, 'promotionUploads/media-owner/banner.png');
  await assertSucceeds(uploadBytes(ownFile, image()));
  console.log('PASS checkpoint: owner upload');
  await assertSucceeds(getBytes(ownFile));
  console.log('PASS checkpoint: owner read');
  await assertFails(getBytes(ref(stranger, 'promotionUploads/media-owner/banner.png')));
  console.log('PASS checkpoint: stranger read denied');
  await assertSucceeds(getBytes(ref(admin, 'promotionUploads/media-owner/banner.png')));
  console.log('PASS checkpoint: admin read');
  await assertFails(getBytes(ref(anonymous, 'promotionUploads/media-owner/banner.png')));
  console.log('PASS checkpoint: anonymous read denied');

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
  console.log('PASS checkpoint: owner overwrite denied');
  await assertFails(deleteObject(ownFile));
  console.log('PASS checkpoint: owner delete denied');

  await assertSucceeds(uploadBytes(
    ref(admin, 'promotionUploads/media-owner/banner.png'),
    image('admin replacement')
  ));
  console.log('PASS checkpoint: admin replacement');
  await assertSucceeds(deleteObject(ref(admin, 'promotionUploads/media-owner/banner.png')));
  console.log('PASS checkpoint: admin delete');

  console.log('PASS: Storage owner paths, private reads, admin access, content-type and size limits, and admin-only update/delete rules.');
} finally {
  await testEnv.cleanup();
}
