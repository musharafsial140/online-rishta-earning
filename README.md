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
RoGo Video now supports direct MP4/WebM uploads (up to 250 MB) to Firebase Storage,
source-file uploads up to Full HD 1080p (including portrait 1080 × 1920), upload
progress, private pending moderation, approved in-app playback, and a download action.
Creator channels, subscriptions, Shorts/Long Video selection, likes, comments, and a
20-video paginated feed with local title/caption and format filters are implemented.
Server-side transcoding, adaptive streaming/HLS, CDN processing, 4K, creator analytics,
and creator monetization are not complete yet. Real-time chat,
audio/video calling, payments, payouts, and production-grade admin authorization
also remain incomplete. Admin email checking in the browser/rules is a demo only;
use trusted backend custom claims before launch. Do not collect CNIC documents or
process real-money transactions with this starter.

## RoGo Call & Chat trust and safety

The planned invite-abuse, report-based moderation, private-chat evidence access, channel moderation, appeals, and future channel monetization requirements are documented in [`docs/ROGO-CALLCHAT-TRUST-AND-SAFETY.md`](docs/ROGO-CALLCHAT-TRUST-AND-SAFETY.md). This is a specification only; these controls must not be treated as live until trusted backend enforcement, security rules, privacy notices, audit logs, and tests are implemented.

## Security and launch checklist
Before enabling real-money deposits, wallet credits, referral commissions, or withdrawals, review [`docs/SECURITY-LAUNCH-CHECKLIST.md`](docs/SECURITY-LAUNCH-CHECKLIST.md). The checklist documents known starter limitations and required production controls; it does not mean those controls are already implemented.

## RoGo Call pricing and sustainable revenue plan

This is an approved product direction for a future release, not an active payment feature:

- Launch RoGo Call & Chat with free basic calling and messaging while the service is being introduced.
- Consider introducing a PKR 100 one-day pass and a PKR 1,000 lifetime-account pass only after usage, infrastructure, support, payment fees, and abuse costs have been measured.
- Give users clear advance notice before any change to the free offering or introduction of paid plans. Never silently charge users or imply that a plan is already available.
- Define “lifetime” in the terms as the lifetime of the user's account/service, with a fair-use policy and clearly disclosed service limitations; do not promise unlimited calls or perpetual availability regardless of operating costs.
- Keep core communication costs funded by genuine operating revenue, not by using new users' deposits or purchases to pay earlier users.
- Do not promise earnings, rewards, referral commissions, or payouts unless a real revenue source, approved eligibility rules, reserves, and trusted backend accounting support them.
- Review the final prices and consumer terms before enabling payments. These proposed prices are not yet wired to checkout or payment processing.

## RoGo Call & Chat anti-spam and moderation policy

The approved invite-abuse escalation and report-review requirements are documented in [`docs/CALLCHAT-ANTI-SPAM-MODERATION-POLICY.md`](docs/CALLCHAT-ANTI-SPAM-MODERATION-POLICY.md). This is a product specification, not an implemented feature. Server-side enforcement, case snapshots, audit logging, privacy disclosures and automated tests are still required before launch.
