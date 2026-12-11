import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const projectId = process.env.FIREBASE_PROJECT_ID;
const adminUid = process.env.ADMIN_UID;
const mode = process.argv[2];

if (!projectId || !adminUid || !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  console.error('Required: FIREBASE_PROJECT_ID, ADMIN_UID, GOOGLE_APPLICATION_CREDENTIALS');
  process.exit(1);
}
if (!['grant', 'revoke'].includes(mode)) {
  console.error('Usage: node scripts/admin-claims.mjs grant|revoke');
  process.exit(1);
}

initializeApp({ credential: applicationDefault(), projectId });
const auth = getAuth();
const user = await auth.getUser(adminUid);

if (mode === 'grant' && (!user.emailVerified || !user.email)) {
  throw new Error('Admin account must have a verified email before granting admin access.');
}

const claims = { ...(user.customClaims || {}) };
if (mode === 'grant') claims.admin = true;
else delete claims.admin;

await auth.setCustomUserClaims(adminUid, claims);
console.log(mode === 'grant'
  ? 'Admin claim granted. Sign out and sign in again to refresh the ID token.'
  : 'Admin claim revoked. Sign out and sign in again to refresh the ID token.');
