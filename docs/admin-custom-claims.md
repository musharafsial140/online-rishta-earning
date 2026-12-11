# Admin Custom Claims bootstrap

This local-only utility grants or revokes the `admin: true` Firebase Auth custom claim. It does not run in the browser and does not deploy anything.

## Safety rules

- Never commit, upload, paste into chat, or share the service-account JSON file.
- Keep the JSON file outside the repository and restrict access to it.
- Use the exact Firebase project ID and the intended administrator's Firebase Auth UID.
- Grant admin only to an account whose email is verified.
- Revoke access immediately if the administrator account is compromised.
- Custom claims are authorization data, not a substitute for protecting the administrator's Google account with strong authentication.

## Local setup

1. Download a service-account key only if you understand the risk, and store it outside this project folder. Do not place it in Git.
2. Install the local admin SDK dependency with `npm install`.
3. Set environment variables in your local terminal:
   - `FIREBASE_PROJECT_ID=online-rishta-earning`
   - `ADMIN_UID=<the administrator's Firebase Auth UID>`
   - `GOOGLE_APPLICATION_CREDENTIALS=<absolute path to the service-account JSON>`
4. Run `npm run admin:grant` to grant the claim, or `npm run admin:revoke` to revoke it.
5. The administrator must sign out and sign in again to refresh the ID token.

## Important migration warning

This tool only manages the claim. The live Firestore Rules and every admin page still use the existing email-based check. Do not run this utility as a claim that the app is already migrated. A separate reviewed change must migrate Firestore Rules and all admin pages together, then the claim can be granted and the new rules deployed in a coordinated order.

## Billing

This script uses Firebase Admin SDK locally and does not enable Firebase billing, create a Cloud Function, or deploy a backend.
