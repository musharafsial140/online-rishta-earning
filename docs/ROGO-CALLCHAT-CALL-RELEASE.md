# RoGo Call & Chat — audio/video call release gate

## Implemented in the Draft branch

- One-to-one browser WebRTC audio and video call setup from an open direct chat.
- Firestore offer/answer and ICE-candidate signaling with room-member security rules.
- Incoming-call accept/reject, end-call cleanup, and a 45-second unanswered invitation timeout.
- Media tracks and Firestore listeners are cleaned up when a call ends or the user leaves the conversation.
- If outgoing call setup fails after an invitation document is created, the invitation is marked ended.
- Automated CI checks cover JavaScript syntax, Firestore/Storage rules, and static call-flow regressions.

## Known limitations — do not describe as production-ready

- The current peer connection uses a public STUN server only. STUN does not relay media. Some mobile carriers, CGNAT, corporate Wi-Fi, and restrictive firewalls require TURN; calls can fail without it.
- Calls are foreground-only. The receiving user must have the matching direct chat open to receive the Firestore invitation. FCM background/closed-app incoming-call notifications are not implemented.
- No two-physical-device end-to-end call test has been recorded yet.
- A passing emulator test validates signaling permissions and data rules, not microphone/camera behavior, carrier connectivity, or real media quality.
- This is browser WebRTC, not a native Android calling implementation.

## TURN service inputs required

Choose a TURN provider (or operate a properly secured coturn service) and configure a backend endpoint that issues short-lived TURN credentials. Do not put a permanent TURN username/password or provider API secret in public JavaScript, Firestore-readable documents, Git, or chat.

Before enabling TURN:
1. Owner selects and pays for/authorizes a TURN provider or supplies their own coturn host.
2. Backend secret is stored in Firebase/Google Cloud Secret Manager, not in the frontend.
3. A callable/HTTPS backend endpoint authenticates the signed-in user and returns short-lived ICE server credentials.
4. The client fetches the temporary ICE server list before creating RTCPeerConnection.
5. Test audio and video in both directions on at least two phones using different mobile carriers and a restrictive Wi-Fi network.
6. Review relay bandwidth, regional coverage, quotas, abuse controls, and expected monthly cost.

## Background incoming-call inputs required

FCM background calls need Firebase Cloud Messaging web configuration, a Web Push VAPID public key, a service-worker messaging handler, user-consented notification permission, device-token registration and revocation, and a trusted backend that sends notifications only after validating call-room membership. Notifications must not expose private message content. Android browser background behavior and battery restrictions must be tested. Do not send FCM server credentials to the browser.

## Two-device acceptance matrix

Record device model, Android version, browser, carrier/network, account IDs (never publish phone numbers), date, and result for:
- Audio call: caller and receiver permissions, ring, accept, two-way sound, mute/device route if supported, hang up.
- Video call: camera permission, local preview, remote video/audio, camera denial, hang up.
- Reject, unanswered expiry, simultaneous calls, network loss/recovery, app background/lock, switch chat, block user, and sign out.
- Repeat on mobile data from two different carriers and on Wi-Fi with restrictive NAT/firewall.

## Android / Play release inputs

- Owner-approved Android application ID/package name and publisher identity.
- Final production domain and explicit production deployment approval.
- Owner-held Android signing key, stored outside the repository.
- Verified Digital Asset Links certificate fingerprint.
- Physical-device QA and Play Console privacy/data-safety/content-rating review.

Keep PR #42 Draft. Do not merge, deploy production, create a signing key, or publish to Play Store without the owner's explicit approval.


## In-call controls increment

- Added caller/callee microphone mute and camera on/off controls for active calls.
- Controls toggle the local MediaStreamTrack `enabled` state; the camera control appears only for video calls.
- Controls reset and hide during call cleanup. Static regression checks cover both controls and cleanup.
- This does not change the STUN-only, foreground-only, or two-device QA release gates.


## Media playback and ICE diagnostics increment

- Caller and receiver now share a guarded remote-media attachment helper that attempts playback on the remote audio/video elements and reports when browser autoplay policy requires a user tap.
- Both peers now report ICE connection failures separately from general peer connection failures, making restrictive NAT/TURN issues easier to identify during device QA.
- Added a dedicated CI regression audit for both caller/receiver media wiring, playback rejection handling, and ICE state diagnostics.
- These changes improve playback feedback and troubleshooting only; they do not add TURN relay service or background calling, and do not replace physical-device tests.

## Optional free Open Relay integration (configuration pending)

- Added a shared TURN-aware peer-connection factory used by both caller and receiver.
- The client accepts Metered Open Relay's credential-scoped ICE-servers URL, validates that the response includes a TURN/TURNS URL, uses a 7-second request timeout, avoids HTTP caching, and caches a valid ICE-server list briefly.
- If the provider is not configured or temporarily unavailable, the app safely falls back to its existing public STUN route and reports that relay is unavailable; it does not claim TURN protection is active.
- The public Metered credential-scoped API key/URL is distinct from the account Secret Key. Never place the account Secret Key in browser code, Git, Firestore, or chat.
- The configuration constant `ROGO_METERED_CREDENTIAL_URL` in `public/callchat.html` is intentionally blank until the owner creates a free Open Relay account and supplies the credential-scoped URL. No provider account or credential can be created on the owner's behalf.
- Metered currently documents 20 GB/month for Open Relay on its free Open Relay page, while its general pricing page describes a 500 MB free trial. Verify the quota displayed in the actual account before relying on a specific allowance.
- This is not a production-readiness claim: two-device, cross-carrier audio/video testing remains mandatory. A relay quota exhaustion or provider outage can still affect calls.


## CI verification — 14 December 2026

- Commit `e707c217380b5d8c90a40dec16316e948887a795` passed both GitHub Actions jobs: JavaScript syntax/design/registration and all app regression audits; Firebase Firestore/Storage emulator security tests.
- The preceding run exposed only a stale service-worker cache-version assertion; the audit now checks `rogo-shell-v85` and the corrected run is green.
- This verifies automated checks, not real-device call quality. TURN configuration is still pending the owner's credential-scoped Open Relay URL; cross-device/cross-carrier tests remain a release gate.
- PR #42 remains Draft and no production deployment or merge was performed.


## Private local call history increment — 15 December 2026

- Added a per-account, per-browser local call history panel for recent audio/video calls.
- Stores call direction, peer display name/UID, call type, time, final state (completed, missed, no answer, declined, cancelled, or failed), and duration when connected.
- Users can delete individual entries or clear the local history. The list is capped at 50 entries.
- Call history is kept in browser local storage on that device only; it is not synchronized to other devices and may be lost if browser data is cleared.
- The service-worker shell cache was bumped to v92 so installed clients can fetch the updated Call & Chat page.
- This does not change the known STUN-only fallback, foreground-only incoming-call behavior, TURN credential requirement, or physical-device release gates.


## Local call history data validation increment — 15 December 2026

- Local call-history records are now normalized when read: oversized IDs and display names are bounded, unknown statuses are converted to a safe failure state, invalid timestamps are replaced, and durations are clamped to a maximum of 24 hours.
- Rendering continues to use text nodes rather than interpreting stored peer names as HTML.
- Added regression assertions for malformed local records and advanced the app-shell cache to v93.
- This is a local-device data-integrity improvement only; it does not add cloud synchronization or change calling-network release gates.

## CI verification — 16 December 2026

- The current Draft branch passed the GitHub Actions JavaScript/design/registration audit and Firebase Firestore/Storage emulator security tests (run 49809563216).
- Call & Chat Get Started routing, three-stage onboarding, verified-profile save, OTP resend cooldown (30 seconds), OTP expiry (2 minutes), WebRTC media/ICE diagnostics, and local call-history regression audits passed in the run.
- Firebase Hosting preview completed successfully for PR #42: https://online-rishta-earning--pr-42-syrmypyr.web.app (temporary preview channel; expires 23 December 2026).
- Firebase reported that it could not automatically add the preview domain to Firebase Authentication authorized domains. Confirm/authorize the preview domain in Firebase Console before relying on phone/Google authentication from that preview.
- These checks do not constitute real-device call acceptance. TURN relay credentials/configuration, background incoming-call notifications, and two-physical-device/cross-carrier audio/video testing remain release gates.
- PR #42 remains Draft. No merge or production deployment was performed.

## CI verification — 16 December 2026 (latest auth-persistence fallback)

- Commit `ea68bfed120be4008174585c7b2159a44d37e908` passed JavaScript syntax and Firebase Firestore/Storage emulator security tests (workflow run 49811546372).
- Firebase Hosting preview deployment completed successfully (workflow run 49811546502); preview version `044c9295617a2a96` is available at https://online-rishta-earning--pr-42-syrmypyr.web.app until 23 December 2026 at 13:47 UTC.
- Authentication now attempts browser-local persistence first and falls back to in-memory persistence if the browser blocks persistent storage. The fallback preserves the active tab session but cannot promise sign-in survives closing the tab/browser.
- Firebase Hosting again reported that it could not automatically authorize the preview domain for Firebase Authentication. Phone/Google sign-in may therefore require the owner to add the preview domain under Firebase Authentication authorized domains.
- PR #42 remains Draft. No merge or production deployment was performed. Passing CI is not a substitute for two-device/cross-carrier call tests, TURN configuration, or background incoming-call notifications.

## Incoming-call push implementation — 16 December 2026 (Draft only)

- Added an opt-in per-device Call & Chat notification panel. The signed-in user grants browser notification permission before an FCM token is requested and stored under the dedicated `callChatNotificationTokens` collection.
- Corrected token lifecycle handling so registration, local device state, Firestore deletion, and Firebase Messaging token revocation use the same Call & Chat token keys and collection.
- The FCM service worker is registered with the narrower `/firebase-messaging/` scope so it does not replace the existing root-scope RoGo offline app-shell worker.
- Added a trusted Firestore-triggered Cloud Function that validates the call room participants and sends a generic incoming-call notification to the receiver's registered devices. The lock-screen text does not reveal the caller's display name.
- Notification clicks carry validated room/call identifiers to Call & Chat. The page verifies that the signed-in user is the intended receiver, the user belongs to the room, the call is still ringing, and the invitation has not exceeded its 45-second ring window; it then opens the matching direct chat where the existing accept/reject controls appear.
- Added CI coverage for token ownership rules, token registration/revocation consistency, service-worker scope isolation, same-origin notification routing, and authenticated/active incoming-call deep links.
- **Not live yet:** the Cloud Function has not been deployed from this Draft branch. Firebase Hosting preview deployment does not deploy Cloud Functions. Deployment affects the Firebase project and must be explicitly approved; do not deploy functions or change production services without the owner's approval. Browser notification permission and real-device FCM delivery still need testing on two physical phones.
- This feature provides a push alert and opens the relevant chat; it does not automatically answer a call or guarantee Android background delivery under every browser/battery setting.

## Latest push-notification CI verification — 16 December 2026

- Draft head `228ff072e4b5acbdb4a390e00598d96219220fb6` passed JavaScript syntax checks and Firebase Firestore/Storage emulator security tests (workflow run `49815696429`).
- The Call & Chat notification lifecycle, owner-only token rules, worker-scope isolation, privacy-minimal notification text, and validated incoming-call deep-link checks are included in the automated suite.
- Firebase Hosting preview deployed successfully (run `49815696436`), version `00fe45188496d9ee`, at https://online-rishta-earning--pr-42-syrmypyr.web.app; this temporary channel expires 23 December 2026 at 14:08 UTC.
- Firebase still cannot automatically add the temporary preview domain to Authentication authorized domains. Phone/Google authentication may require owner authorization in Firebase Console.
- The incoming-call Cloud Function remains code-only in the Draft branch. Hosting preview deploys static hosting only; the function has not been deployed. No production function deployment, merge, or production hosting deployment was performed.


## Notification token lifecycle hardening — 17 December 2026

- Device push registration is now revoked when the signed-in account changes or signs out: the previous account's Firestore token document is deleted and Firebase Messaging's device token is unregistered.
- Added an auth-state revision guard so a stale asynchronous cleanup callback cannot overwrite a newer account's notification state.
- Firestore token documents can only be created by the signed-in owner; updates must preserve the owner and token and may change only the timestamp. Another user cannot overwrite a token document by changing its UID.
- Added regression assertions for sign-out/account-switch cleanup, stale auth callback protection, and owner-only token updates.
- These changes are committed to the Draft branch. The newest workflow results are not yet available; do not describe this increment as CI-verified until Actions reports it.
- The incoming-call Cloud Function remains undeployed. Do not deploy Firebase Functions or alter production services without explicit owner approval.


## Current status correction — 17 December 2026

This section supersedes earlier statements above that described background incoming-call notifications as unimplemented. The historical sections are retained to preserve the implementation record.

- **Foreground WebRTC calling:** one-to-one browser audio/video signaling, local mute/camera controls, guarded remote media playback, ICE diagnostics, queued fast-answer handling, and call cleanup are implemented in the Draft branch. This is not native Android calling.
- **TURN:** the client supports an optional Metered credential-scoped ICE-server endpoint with timeout, no-store fetch, response validation, short-lived caching, and STUN fallback. The endpoint is intentionally unconfigured; STUN fallback is not a relay and may fail on restrictive networks.
- **Background incoming-call alert:** opt-in FCM device token registration/revocation, a scoped messaging service worker, same-origin notification click routing, and a trusted Firestore-triggered Cloud Function are implemented in code. The function rechecks live ringing state and both block directions immediately before FCM send, uses an owner-matched delivery lease, sends in batches of at most 500 tokens, and removes invalid tokens.
- **Not deployed/live:** PR #42 Hosting Preview deploys static hosting only. The Cloud Function has not been deployed; real FCM delivery has not been verified on physical devices. Do not deploy Functions or change production Firebase services without explicit owner approval.
- **Automated verification:** commit `3a0cc7887e361728f5e8e9db27c50b43e34e4f7e` passed JavaScript/design/Call & Chat audits and Firebase Firestore/Storage emulator security tests; the temporary Hosting Preview deployment succeeded.
- **Remaining release gates:** owner-configured TURN credentials, Firebase Authentication preview-domain authorization for phone sign-in, actual SMS/OTP provider deployment and delivery, approved Cloud Functions deployment, and two-physical-device audio/video plus background-notification tests across different networks.



## FCM total-delivery failure retry hardening — 17 December 2026

- Firebase Admin `sendEachForMulticast` can resolve normally even when every individual device send fails. The incoming-call trigger now detects a zero-success result with non-stale token failures, throws into its retry path, and releases only its own active delivery lease so a transient FCM outage does not permanently suppress the alert.
- Invalid/unregistered tokens are removed. If every token is stale and no device accepted the message, the delivery record is marked `no_valid_tokens` rather than falsely marked `sent`; the removed-token count is recorded.
- Added regression assertions for retry ordering, lease-release path, stale-token outcome, and delivery status.
- Code and audit commits: `ce75f50ae795998d98594ca38d39da4b399ec9bb`, `ae666c59b538c623d2c74f679f4cce1dac5a9220`.
- CI results are pending. This is a code-level reliability fix; actual FCM delivery still requires approved Cloud Functions deployment and two-device testing.



- Follow-up correction: enabled `retry: true` on the Firestore event trigger itself and added an audit assertion. This is required for the thrown transient-failure path to be retried by the event platform; merely throwing from the handler would not be sufficient with retries disabled.
- Trigger retry configuration commit: `2b38d6127712544bc561904f5a789f3f380525fb`; regression assertion commit: `14fb6bf6af73bbcd2a996e0f7e5f6ec243819a08`.


## CI verification — 19 December 2026

- Draft head `98debcd1aa6773ec6bd9b5a64d59c522c942034e` passed the JavaScript syntax and application regression job (workflow run `50501058603`).
- Firebase Firestore and Storage Emulator security tests also passed in the same workflow run, including the Call profile avatar-path rules and legacy profile compatibility checks.
- Temporary Firebase Hosting Preview deployment succeeded (workflow run `50501058508`), publishing version `35cf7d81f1c78852` to https://online-rishta-earning--pr-42-syrmypyr.web.app. The channel expires 26 December 2026 at 14:50 UTC.
- Firebase again warned that it could not add the temporary preview hostname to Authentication Authorized domains. The owner must add `online-rishta-earning--pr-42-syrmypyr.web.app` in Firebase Console → Authentication → Settings → Authorized domains before testing Phone or Google sign-in on this preview.
- PR #42 remains Draft and unmerged. Hosting Preview deploys static Hosting only: the incoming-call Cloud Function remains undeployed, Metered TURN credentials remain unconfigured, and real two-device/cross-carrier tests remain outstanding.
- No production Hosting deployment, Firebase Functions deployment, or merge was performed.


## Opted-in device token rotation — 19 December 2026

- When a user has already enabled incoming-call notifications on a device, Call & Chat now quietly checks the Firebase Messaging token on sign-in/page load.
- If Firebase returns a different token, the app registers the replacement against the currently authenticated UID, then removes the previous token document and updates the device-local token record.
- The refresh path checks the auth-state revision and current UID after asynchronous operations so an old account callback cannot intentionally continue updating a newer account's notification UI.
- The change does not request notification permission again: it only runs for a device that already has a saved opt-in token and granted browser permission.
- Static regression checks now cover token rotation detection, owner-scoped registration, old-token cleanup, and account-change guards.
- This is code-level hardening only. FCM token rotation behavior and delivery must still be tested on physical devices after the Cloud Function and notification configuration are approved and deployed.


## CI verification — 20 December 2026

- Latest Draft head: `3e819da95d0a3c0d543c9d9548f32e4e0c38d98e`.
- GitHub Actions JavaScript syntax/application regression audit: **passed**.
- Firebase Firestore and Storage Emulator security tests: **passed**.
- Firebase Hosting Preview deployment: **passed**, version `a6a61094cd522704`; preview URL: https://online-rishta-earning--pr-42-syrmypyr.web.app (expires 26 December 2026 at 18:51 UTC).
- Firebase could not automatically add the preview hostname to Authentication Authorized domains. Owner authorization is still required before relying on Phone/Google sign-in at the preview URL.
- The preview workflow's dependency installation reported 15 npm audit findings (14 moderate, 1 high). These have not yet been triaged or remediated; review the dependency tree before production release.
- PR #42 remains Draft and unmerged. The incoming-call Cloud Function remains undeployed, Metered TURN credentials remain unconfigured, and real two-device/cross-carrier audio/video and FCM delivery tests remain outstanding.
- No production Hosting deployment, Firebase Functions deployment, or merge was performed.
