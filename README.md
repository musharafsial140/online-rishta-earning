# RoGo — All-in-One App

RoGo is a multi-service web app/PWA with four connected areas: Rishta, Earning, Video, and Call & Chat. The central dashboard is the main entry point; each service also has its own installable page where supported by the browser.

## Current app areas

- **RoGo Rishta:** email/password accounts, 18+ profile submission, pending admin review, approved-profile directory, location filters, profile privacy, and profile-photo URL preview.
  - Signup also supports an optional international phone number and a selectable Pakistan SIM brand (Jazz, Zong, Telenor, or Ufone); phone details are private to the account owner. Phone SMS verification and unique-phone enforcement are not implemented yet. Only approved profiles are visible to other users.
- **RoGo Earning:** task listings and proof submissions, direct-invite attribution/team display, wallet history, and an admin review interface. Referral attribution is not a commission system. Withdrawal requests are disabled until a secure payout backend is available.
- **RoGo Video:** direct MP4/WebM uploads (up to 250 MB), source metadata checks up to Full HD 1080p, upload progress, private pending moderation, approved playback/download, creator channels, subscriptions, Shorts/Long Video selection, likes, comments, and a paginated feed.
- **RoGo Call & Chat:** browser-based messaging and safety/reporting controls. Native Android calling, real audio/video calls, and offline Mesh transport are not production-ready.
- **All-in-One/PWA:** central dashboard, separate service entry pages, install manifests, and an offline app shell.

## Development and preview

The active development work is in the Draft pull request [#38](https://github.com/musharafsial140/online-rishta-earning/pull/38), branch `feature/rishta-photo-preview`. Keep this pull request Draft until the owner explicitly authorizes a merge. Do not merge or deploy production without that explicit authorization.

The temporary Firebase Hosting preview is:
https://online-rishta-earning--pr-38-5jsd0d3d.web.app

Firebase Authentication may require the preview domain to be added to the project's Authorized domains before sign-in works there. The preview is temporary and is not the production release.

## Security and real-money restrictions

This project is not yet approved for production handling of money or sensitive identity documents.

- Admin authorization still relies on a demo email-based check. Production requires Firebase Authentication custom claims and trusted backend authorization.
- Wallet crediting and task approval still need trusted backend enforcement, an append-only ledger, idempotency, audit logs, and reconciliation.
- Deposit receipt storage and verification need a production-grade private upload and payment-verification workflow. Do not treat a screenshot alone as proof of payment.
- **Withdrawals remain disabled.** Do not enable JazzCash, Easypaisa, or bank payouts until server-side balance reservation, payout review, verified recipient ownership, fees/limits, and paid/rejected status transitions are implemented and tested.
- Referral records currently capture direct inviter attribution only. No team-level commission rate, multi-level payout, qualifying event, or reward schedule is implemented or promised.
- Do not collect CNIC documents or process real-money deposits, wallet credits, commissions, or withdrawals until the security launch checklist is completed.

See [docs/SECURITY-LAUNCH-CHECKLIST.md](docs/SECURITY-LAUNCH-CHECKLIST.md) for the required release gates and [docs/ROGO-CALLCHAT-TRUST-AND-SAFETY.md](docs/ROGO-CALLCHAT-TRUST-AND-SAFETY.md) for Call & Chat requirements.

## Verification

The latest recorded GitHub Actions run for the current PR head passed:
- JavaScript syntax and app/design/configuration audits
- Firestore and Firebase Storage Emulator security tests
- Temporary Firebase Hosting preview deployment

Passing automated tests does not replace real-device/browser testing, production security review, or the remaining backend work listed above.
