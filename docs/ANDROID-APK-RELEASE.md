# RoGo Android APK and Play Store release path

## Current state

RoGo is currently a multi-page Progressive Web App (PWA). The All-in-One dashboard and the four standalone app pages have web app manifests and a service-worker shell. Supported Android browsers can install the PWA from the HTTPS website.

**There is no verified signed Android APK or Android App Bundle (AAB) in this repository yet.** A successful Firebase Hosting Preview is a web deployment, not an APK build and not a Play Store release.

## Recommended packaging route

Use a Trusted Web Activity (TWA) wrapper for the existing HTTPS PWA, rather than rebuilding the four web apps as separate native apps before the web release is stable.

1. Confirm the final public HTTPS domain and production release approval.
2. Choose and approve the Android application ID (package name), for example a reverse-domain identifier owned by the publisher. Do not assume a sample ID is available or use it without approval.
3. Create and securely store the Android signing key. Keep the private keystore and passwords out of GitHub source, chat messages, and repository files. Configure protected GitHub Actions secrets or build in a trusted local Android environment.
4. Generate the TWA Android project using the final domain, application ID, app name, and verified 512px launcher artwork.
5. Publish the Digital Asset Links file at /.well-known/assetlinks.json on the final domain. It must contain the exact package name and SHA-256 fingerprint of the release signing certificate.
6. Build a signed Android App Bundle (AAB) for Google Play. Keep a separately signed APK only if direct installation is also required.
7. Test installation, app-link verification, back navigation, external links, file upload, camera/media permissions, phone OTP, and all four app entry routes on physical Android devices.
8. Complete Play Console identity, privacy policy, data-safety, content-rating, target-API, and app-review requirements before submitting.

## Release blockers to resolve

- The owner must approve the Android application ID / package name and Play Store publisher identity.
- A release signing key must be generated and securely held by the owner; it must never be committed to this repository.
- Production domain and Digital Asset Links certificate fingerprint must be finalized.
- The current PR is Draft. No production deployment or merge is authorized yet.
- Firebase Authentication preview domains may need explicit allowlisting; preview SMS success is not a substitute for production-domain testing.
- The manual Android device QA matrix in ROGO-MOBILE-RELEASE-QA.md must be completed.
- Real-money Earning deposits, wallet crediting, commissions and withdrawals are not production-ready. Do not represent these as enabled in a Play Store listing.
- Experimental browser WebRTC calls use STUN only and are not production-reliable; TURN relay, FCM background-call notifications, and two-device QA remain incomplete. Native Android calling, offline mesh, video transcoding/CDN and other documented limitations must not be advertised as available features.

## Safety

Keep PR #42 Draft. Do not merge, deploy Production Hosting or Firebase rules, create or use a signing key, or submit an app to Play Console without the owner's explicit approval.