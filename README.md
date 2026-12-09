# Online Rishta & Earning — Firebase-configured starter

This is a starter web app, not a complete production matrimonial or financial platform.

## Included
- Urdu/English landing page with Rishta and Earning sections
- Firebase email/password sign-up and login
- 18+ Rishta profile submission to Firestore with pending status
- Approved profile search and demo admin review page

## Firebase
The web config is prefilled for project `online-rishta-earning` in `public/firebase-config.js`.
Enable Email/Password Authentication and create Firestore if not already done.
Publish `firestore.rules` in Firebase Console.

## Deploy
From this folder, with Firebase CLI installed and logged in:
`firebase deploy --only hosting,firestore:rules,firestore:indexes`

## Not implemented
No file upload, private video storage, real-time chat, payments, payouts, wallet,
KYC workflow, or production-grade admin authorization. Admin email checking in
the browser/rules is a demo only; use trusted backend custom claims before launch.
Do not collect CNIC documents or process real-money transactions with this starter.

## Security and launch checklist
Before enabling real-money deposits, wallet credits, referral commissions, or withdrawals, review [`docs/SECURITY-LAUNCH-CHECKLIST.md`](docs/SECURITY-LAUNCH-CHECKLIST.md). The checklist documents known starter limitations and required production controls; it does not mean those controls are already implemented.
