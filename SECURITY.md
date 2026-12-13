# RoGo Security and Launch Checklist

This checklist describes the minimum work required before RoGo handles real users' private data or real money. The current browser-based app is a development starter, not a production financial platform.

## Current limitations

- The admin email check in browser JavaScript and the matching Firestore rule is a demo gate, not production-grade administrator authorization.
- A user who can alter browser code must never gain admin privileges or approve profiles, deposits, task rewards, wallet changes, or withdrawals.
- Client-side wallet updates and approval flows are not a trusted financial ledger.
- Referral attribution written by a signup client is useful for basic tracking only. It is not sufficient proof for commission eligibility or payout.
- Withdrawal creation is intentionally disabled in the current Firestore rules and UI. Keep it disabled until a trusted backend flow is implemented and reviewed.
- Deposit receipt images are currently stored in Firestore documents as data. Do not use this pattern for production receipt storage or sensitive identity documents.

## Required before production

### 1. Administrator authorization
- Move admin authorization to Firebase Authentication custom claims set only by a trusted Admin SDK environment.
- Update Firestore rules and every privileged backend endpoint to require the admin custom claim, not an email string supplied or checked by client code.
- Keep service-account credentials out of the repository and browser.
- Enable MFA for administrator accounts and maintain an auditable process for granting and revoking admin access.
- Verify that ordinary users cannot read or write admin-only records even if they modify the website in developer tools.

### 2. Wallet and money movement
- Move deposit approval, task reward crediting, wallet adjustments, and withdrawal processing into trusted server-side functions.
- Use an append-only transaction ledger with unique idempotency keys; never trust a balance or reward amount sent by the browser.
- Make each approval and corresponding ledger/balance update atomic. Prevent duplicate approval, replay, negative balances, and concurrent overspending.
- Require manual reconciliation and an audit trail for every financial adjustment.
- Keep withdrawal requests disabled until server-side balance reservation, review, payment confirmation, and failure/reversal handling are implemented.
- Do not describe a deposit request as a completed payment until funds have been independently verified.

### 3. Referral and team bonuses
- Keep referral tracking separate from commission accounting.
- Do not credit referral bonuses until the business rules are explicitly approved: qualifying event, levels, rate or fixed amount, caps, minimum activity, payout timing, reversals, and fraud handling.
- Validate inviter attribution and eligibility on the trusted backend. Prevent self-referrals, duplicate accounts, attribution changes, circular relationships, and repeated rewards.
- Record each commission as an immutable, uniquely identified ledger event so retries cannot pay twice.
- Provide an admin audit report showing the qualifying event and rule used for each commission.

### 4. User data and uploads
- Do not collect CNIC, bank credentials, passwords, or other sensitive documents in public profile fields.
- Store any future private uploads in Firebase Storage with restrictive per-user rules, file type/size validation, and short-lived authorized access.
- Avoid placing private receipt data in broadly readable Firestore documents.
- Add retention and deletion procedures for personal information.

### 5. Operational safeguards
- Apply App Check, rate limits, abuse monitoring, and server-side input validation where appropriate.
- Keep production and test Firebase projects separate.
- Review Firestore rules, Storage rules, indexes, and backend IAM permissions before release.
- Add automated security tests for ordinary users, admins, unauthorized requests, duplicate financial events, and concurrent requests.
- Complete browser and mobile-device testing, backup/recovery planning, and a documented incident response process.

## Release gate

Do not enable real-money deposits, commissions, wallet withdrawals, or public production launch until the relevant trusted backend, authorization, ledger, fraud controls, and security tests are implemented and independently reviewed. A successful website build or a passing client-side check does not satisfy this release gate.

## Review findings — 2026-12-09

The following items were confirmed by reading the current Firestore rules and browser admin pages. They are release blockers, not items that can be safely fixed by changing a browser page alone.

- **Administrator identity:** `isAdmin()` and the admin pages rely on the email `creationsm786@gmail.com`. Replace this with Firebase Authentication custom claims issued by a trusted Admin SDK environment before production. Do not simply change the email string.
- **Financial approvals:** deposit approval, task-reward crediting, and withdrawal settlement are initiated by browser admin code. Firestore rules currently trust the email-based admin check. Move all balance/ledger mutations to trusted server-side functions with idempotency, audit records, and authorization checks before real-money use.
- **Reports and published records:** the current rules allow public reads of records marked `published` in `reports` and `blueTickApplications`. Confirm that no private reporter/application fields are exposed; preferably publish a separate, minimal public document rather than exposing the full private record.
- **Storage uploads:** the promotion upload rule checks declared MIME type and file size, but does not inspect file contents. Treat it as a convenience check, not malware or content validation.
- **Push notifications:** `firebaseVapidKey` in `public/firebase-config.js` is blank. Web push cannot be fully configured until the project's public Web Push VAPID key is supplied and the browser flow is verified.
- **Withdrawals:** the earning page currently shows withdrawal as disabled and Firestore rules deny user-created withdrawal records. Keep this state until a trusted withdrawal reservation/payment workflow is implemented. Do not enable the client handler by itself.

### Verification status

This was a source-code review only. Automated rules tests, browser/device tests, deployment, and live Firebase verification have **not** been run. Do not treat this review as a production security certification.
