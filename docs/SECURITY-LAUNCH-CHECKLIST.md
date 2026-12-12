# RoGo Security and Launch Checklist

This checklist records the security work required before RoGo handles real users' money or private identity information. It documents known limitations; it does not claim that the items are already implemented.

## Current known limitations

- The admin check still relies on the fixed email address `creationsm786@gmail.com`. Browser admin pages and Firestore/Storage rules now also require Firebase's `email_verified` flag, which blocks an unverified account using that address. This is defense in depth only: a fixed email check is still a demo gate, not production-grade administrator authorization. Replace it with Firebase Authentication custom claims and trusted backend authorization before launch.
- Referral records currently capture direct inviter attribution only. No referral commission rate, level structure, eligibility rule, reversal policy, or payout schedule has been approved or implemented.
- Deposit request creation is disabled in Firestore rules and the user interface until verified payment instructions, private receipt storage, and a secure review/reconciliation workflow are ready. Legacy receipt fields remain in the schema and must not be used for new submissions.
- Deposit approval and wallet crediting are currently initiated by admin-page client code. Real-money balance changes must be enforced by a trusted backend.
- Task submission approval and wallet crediting also require trusted backend enforcement and auditability.
- New withdrawal requests are intentionally disabled in the current app. Do not re-enable them until a secure payout workflow exists.
- The README describes the app as a starter and explicitly says it is not production-grade.

## Required before real-money launch

### Administrator access
- Move administrator authorization to Firebase Authentication custom claims assigned only by a trusted, restricted administrative process.
- Enforce admin privileges in Firestore rules and callable/server endpoints using verified claims; do not rely on a browser-side email comparison.
- Review and restrict who can assign or revoke admin claims.
- Record administrator actions with actor UID, timestamp, target record, and action.

### Wallet and financial ledger
- Route all balance changes through trusted Cloud Functions or another authenticated backend.
- Use an append-only transaction ledger as the source of truth; do not let clients write wallet balances or financial transactions.
- Make approvals idempotent so repeated clicks or retries cannot credit a user twice.
- Validate amounts, ownership, request status, and available balance on the server.
- Reserve funds atomically when withdrawals are requested; release reservations only through a defined cancellation/rejection path.
- Add reconciliation and an auditable correction process.

### Deposits and receipts
- Store receipt files in private Firebase Storage (or equivalent private object storage), not base64 fields in Firestore.
- Apply strict file size/type validation and access rules.
- Verify payment through the relevant payment provider or a documented manual reconciliation process before crediting a wallet.
- Never treat a screenshot alone as conclusive proof of payment.

### Withdrawals
- Keep user withdrawal creation disabled until server-side balance reservation, identity/ownership checks, payout review, and status transitions are implemented.
- Define supported payout channels, minimum/maximum amounts, fees, processing times, rejection handling, and user notifications.
- Require an authorized backend/admin action for marking a withdrawal paid.

### Referrals and commissions
- Keep referral attribution separate from commission entitlement.
- Before implementing commission credits, obtain explicit business rules: qualifying event, commission amount/rate, levels, eligibility, caps, reversals, fraud handling, and payout timing.
- Validate referral attribution and qualifying events on the backend; prevent self-referrals, duplicate rewards, and client tampering.
- Do not display or promise a commission amount until the rules are approved and implemented.

### Privacy and operations
- Publish a privacy notice and terms that accurately describe data collection, retention, and user rights.
- Define a secure process for account deletion and handling profile/photo removal.
- Add rate limits, abuse monitoring, backups, operational alerts, and an incident-response procedure.
- Review Firestore and Storage rules with automated security tests and a separate manual review.
- Complete browser and mobile-device testing before release.

## Release gate

Do not merge or deploy a release that enables real-money deposits, wallet credits, commissions, or withdrawals until the relevant backend controls, rules, tests, and operational procedures are complete and reviewed. This checklist itself does not authorize a merge or deployment.
