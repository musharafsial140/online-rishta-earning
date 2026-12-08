import { readFile } from 'node:fs/promises';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds
} from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, query, setDoc, updateDoc, where, orderBy, serverTimestamp } from 'firebase/firestore';

const projectId = 'demo-rogo-rules';
const rules = await readFile(new URL('../firestore.rules', import.meta.url), 'utf8');
const testEnv = await initializeTestEnvironment({
  projectId,
  firestore: { rules, host: '127.0.0.1', port: 8080 }
});

const profile = (uid, overrides = {}) => ({
  uid, name: 'Test User', gender: 'male', age: 25, city: 'Lahore',
  education: 'Graduate', profession: 'Farmer', about: '',
  photoUrl: '', status: 'pending', createdAt: new Date(),
  province: 'Punjab', district: 'Lahore', tehsil: 'Model Town',
  ...overrides
});

try {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'profiles/pending-owner'), profile('pending-owner'));
    await setDoc(doc(context.firestore(), 'profiles/approved-user'), profile('approved-user', { status: 'approved' }));
  });

  const owner = testEnv.authenticatedContext('pending-owner').firestore();
  const stranger = testEnv.authenticatedContext('stranger').firestore();
  const admin = testEnv.authenticatedContext('admin', { email: 'creationsm786@gmail.com' }).firestore();
  const anonymous = testEnv.unauthenticatedContext().firestore();

  await assertSucceeds(getDoc(doc(owner, 'profiles/pending-owner')));
  await assertFails(getDoc(doc(stranger, 'profiles/pending-owner')));
  await assertFails(getDoc(doc(anonymous, 'profiles/pending-owner')));
  await assertSucceeds(getDoc(doc(stranger, 'profiles/approved-user')));
  await assertSucceeds(getDoc(doc(anonymous, 'profiles/approved-user')));
  await assertSucceeds(getDocs(query(collection(stranger, 'profiles'), where('status', '==', 'approved'), orderBy('createdAt', 'desc'))));
  await assertFails(getDocs(collection(stranger, 'profiles')));

  await assertSucceeds(updateDoc(doc(owner, 'profiles/pending-owner'), {
    name: 'Updated Name', province: 'Punjab'
  }));
  await assertFails(updateDoc(doc(owner, 'profiles/pending-owner'), { status: 'approved' }));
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
  await assertFails(setDoc(doc(owner, 'profiles/invalid-photo'), profile('invalid-photo', { photoUrl: 'http://example.com/a.jpg' })));

  await assertSucceeds(getDoc(doc(admin, 'profiles/pending-owner')));
  await assertSucceeds(updateDoc(doc(admin, 'profiles/pending-owner'), { status: 'approved' }));
  await assertSucceeds(getDoc(doc(stranger, 'profiles/pending-owner')));

  console.log('PASS: pending privacy, approved visibility, owner edits, immutable review fields, profile validation, admin review.');
} finally {
  await testEnv.cleanup();
}
