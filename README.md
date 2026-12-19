# RoGo — All-in-One App

RoGo is a multi-service web app/PWA with four connected areas: Rishta, Earning, Video, and Call & Chat. The central dashboard is the main entry point; each service also has its own installable page where supported by the browser.

## Current app areas and verified limits

- **RoGo Rishta:** email/password accounts, 18+ profile submission, pending admin review, approved-profile directory with cursor pagination, worldwide country selection and free-text region/district/city fields, profile privacy, optional private qualification-document upload, and owner profile editing while pending.
  - Profile form values are cached locally in the signed-in owner's browser database (IndexedDB). Users can export a separate JSON backup, restore it only to the same signed-in account, review the restored form, and submit it themselves. Clearing the device copy does not delete the server profile; the backup file is separate and must be kept by the user.
  - Optional profile photo/video uploads support private, public-to-approved-users, or selected-viewer access. Storage Rules enforce owner uploads, profile-approval gating, viewer selection, and per-file limits (5 MB photo / 50 MB video). Storage is not unlimited; users can replace or remove media through the media controls.
  - The registration page does **not** ask for a profile-photo URL. Qualification details and certificate upload are optional. Phone number and network details are optional and stored in the owner's private account record; SMS verification and unique-phone enforcement are not implemented.
  - Country selection includes the countries supported by the phone-number metadata library. Region, district, and city are entered as text so members outside Pakistan can register; local neighborhood/village fields are optional. The directory is not yet a verified global gazetteer or localized multi-language product.
- **RoGo Earning:** task listings and proof submissions, direct-invite attribution/team display, wallet history, and admin review interfaces. Deposit request creation is disabled until verified payment instructions, private receipt storage, and a secure review/reconciliation workflow are ready.
  - Referral attribution is not a commission system. Team bonuses and commission rates are not implemented or promised. Deposit receipt handling and wallet crediting are not production-ready. Withdrawal requests remain disabled.
- **RoGo Video:** direct MP4/WebM uploads (up to 250 MB), browser-readable source metadata checks up to Full HD 1080p, upload progress, private pending moderation, approved playback/download, creator channels, subscriptions, Shorts/Long Video selection, likes, comments, and a paginated feed.
  - Server-side transcoding, adaptive bitrate/HLS, CDN processing, 4K, creator monetization, and advanced analytics are not implemented. Codec/device compatibility still requires real-device testing.
- **RoGo Call & Chat:** browser-based direct and group messaging, channels, safety/reporting controls, phone OTP onboarding, profile setup, and experimental one-to-one WebRTC audio/video calling while both people keep the direct chat open.
  - **TURN:** the client supports an optional Metered credential-scoped ICE-server endpoint with timeout, response validation, short-lived caching, and STUN fallback. The endpoint is intentionally blank until the owner supplies the credential-scoped URL; STUN fallback is not a media relay, so calls can fail on restrictive mobile/carrier networks.
  - **Incoming-call notifications:** opt-in FCM token registration/revocation, a separately scoped messaging service worker, same-origin notification routing, and a trusted Firestore-triggered Cloud Function are implemented in the Draft code. The Cloud Function has **not** been deployed, and real FCM delivery has not been verified on physical phones. Hosting Preview does not deploy Cloud Functions.
  - Previously opted-in devices now check for rotated FCM tokens and replace their owner-scoped token record after authentication checks. This refresh path is covered by static regression tests; it is not proof of live FCM delivery.
  - Native Android calling and offline Mesh transport are not implemented. Selecting online/experimental-offline mode does not change the phone's Wi-Fi/mobile-data setting. Two-device, cross-carrier audio/video and notification testing remains required.
- **All-in-One/PWA:** central dashboard, separate service entry pages, install manifests, and an offline app shell. Offline shell support does not mean all app services work without internet.

## Development and preview

The active development work is in the Draft pull request [#42](https://github.com/musharafsial140/online-rishta-earning/pull/42), branch `feature/global-rogo-rollout`. Keep this pull request Draft until the owner explicitly authorizes a merge. Do not merge or deploy production without that explicit authorization.

Latest verified Firebase Hosting preview (temporary):
https://online-rishta-earning--pr-42-syrmypyr.web.app

The latest preview deployment succeeded. Firebase warned that it could not add the temporary preview domain to Authentication's Authorized domains. Before testing phone or Google sign-in on this preview, open Firebase Console → Authentication → Settings → Authorized domains and add `online-rishta-earning--pr-42-syrmypyr.web.app`. This is a Firebase project setting and has not been changed automatically. Hosting preview success does not mean Authentication is ready or that production was deployed. Do not add unrelated domains or change production settings without owner approval.

See [docs/ROGO-RISHTA-ONBOARDING-QA.md](docs/ROGO-RISHTA-ONBOARDING-QA.md) for the onboarding and location manual test matrix. See [docs/ROGO-MOBILE-RELEASE-QA.md](docs/ROGO-MOBILE-RELEASE-QA.md) for the four-app mobile release matrix and device testing requirements. See [docs/ANDROID-APK-RELEASE.md](docs/ANDROID-APK-RELEASE.md) for the Android APK / Play Store packaging path and remaining release inputs. See [docs/ROGO-CALLCHAT-CALL-RELEASE.md](docs/ROGO-CALLCHAT-CALL-RELEASE.md) for TURN, FCM, two-device calling tests, and Android release inputs.

## Security and real-money restrictions

This project is not yet approved for production handling of money or sensitive identity documents.

- Admin access now additionally requires the designated email to be verified in Firebase Auth, in both browser admin pages and Firestore/Storage rules. This is only a temporary defense-in-depth gate; it still relies on a fixed email address and is not a substitute for Firebase Authentication custom claims and trusted backend authorization.
- Wallet crediting and task approval still need trusted backend enforcement, an append-only ledger, idempotency, audit logs, and reconciliation.
- Deposit receipt storage and verification need a production-grade private upload and payment-verification workflow. Do not treat a screenshot alone as proof of payment.
- **Withdrawals remain disabled.** Do not enable JazzCash, Easypaisa, or bank payouts until server-side balance reservation, payout review, verified recipient ownership, fees/limits, and paid/rejected status transitions are implemented and tested.
- Referral records currently capture direct inviter attribution only. No team-level commission rate, multi-level payout, qualifying event, or reward schedule is implemented or promised.
- Do not collect CNIC documents or process real-money deposits, wallet credits, commissions, or withdrawals until the security launch checklist is completed.

See [docs/SECURITY-LAUNCH-CHECKLIST.md](docs/SECURITY-LAUNCH-CHECKLIST.md) for required release gates and [docs/ROGO-CALLCHAT-TRUST-AND-SAFETY.md](docs/ROGO-CALLCHAT-TRUST-AND-SAFETY.md) for Call & Chat requirements.

## Verification

GitHub Actions checks include JavaScript syntax, app/design/configuration audits, the Rishta onboarding regression audit, Firestore and Firebase Storage Emulator security tests, and a temporary Hosting preview deployment.

Passing automated tests does not replace the manual device/browser matrix in the onboarding QA guide, production security review, or the remaining backend work listed above.
