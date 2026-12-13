# RoGo mobile release QA matrix

This is a manual release checklist. Automated HTML checks can catch missing viewport metadata and basic navigation/status affordances, but cannot prove that a page renders correctly on every phone.

## Firebase preview and authentication setup
- Each temporary Hosting Preview uses a generated `*.web.app` domain. Add the exact preview hostname under Firebase Console → Authentication → Settings → Authorized domains before testing SMS phone authentication on that preview.
- The latest PR #42 preview deployment reported that Firebase Auth could not automatically add/sync its preview domain. Treat SMS OTP testing on that preview as blocked until the hostname is authorized.
- Re-test SMS OTP on the final production domain after the owner approves production release; do not use preview success as proof that SMS delivery is configured.
- Review dependency audit findings before production. The latest preview install reported 15 npm vulnerabilities (14 moderate, 1 high); investigate and resolve with compatible dependency updates before release rather than running an unreviewed force upgrade.

## Devices and browsers
- Android phone, current Chrome.
- Android phone, one additional browser (Samsung Internet or Firefox).
- Desktop Chrome/Edge at a narrow mobile viewport and normal desktop width.
- Test Urdu RTL and English LTR where the language control is available.

## Shared checks for all four apps
- Open from the All-in-One dashboard and directly by each standalone page URL.
- Confirm the page fits the viewport without horizontal scrolling at 320, 360, 390 and 430 CSS pixels.
- Check that buttons and inputs are reachable with the on-screen keyboard open; no action is hidden behind the keyboard.
- Verify text is readable at default and enlarged system font sizes.
- Confirm status/error messages are visible and announced, and that controls can be reached by keyboard.
- Install the All-in-One PWA and each standalone app (Rishta, Earning, Video, Call & Chat) separately where the browser supports it; launch each from the home screen, then update/reopen after a service-worker version change.
- When opening each app inside the All-in-One dashboard, confirm its standalone install control/card is hidden; when opening the app directly, confirm its install control remains available until installed.
- On Call & Chat, verify the standalone install card opens the browser install prompt when available, gives Chrome menu guidance when no prompt is available, and is hidden inside the All-in-One embedded view or after installation.
- On Earning, open the actual manifest start page (`/earning-welcome.html`) directly; verify its own Earning manifest is linked, the install button gives the browser prompt when available, Chrome menu guidance otherwise, and installed-state feedback after installation.
- Test slow network, offline navigation, and reconnect behavior. Offline shell availability must not be presented as offline account/chat functionality.

## RoGo Rishta
- Get Started opens the form immediately; location permission is requested only after user action.
- Denying location or disabling Location does not block manual registration.
- Verify required-field markers, optional certificate upload, password visibility, and country calling-code search.
- Pending profiles remain private; test owner editing and approved directory visibility with separate accounts.
- Test photo/video privacy modes and selected-viewer access with owner, selected viewer, and unrelated account.

## RoGo Earning
- Confirm invite link copy and team pagination on a small screen.
- Verify task proof submission and status feedback.
- Confirm deposits and new withdrawals remain visibly disabled; do not send real money or promise referral commissions.
- Confirm the displayed wallet history is read-only to ordinary users.

## RoGo Video
- Test feed pagination, Shorts/long-video layout, player sizing, and upload form validation.
- Verify pending content is not public before moderation.
- Confirm upload progress/error feedback and retry behavior on a weak connection.
- Live streaming, transcoding, CDN delivery and monetization are not release-ready unless separately implemented and tested.

## RoGo Call & Chat
- Verify Get Started appears first; the shared email/Gmail account gate must not appear on Call & Chat. Get Started opens phone signup, SMS verification must succeed before the profile form, and the app sections remain hidden until the profile is saved. Verify existing-user login. Account registration is phone-number based; no Gmail address or password is required for Call & Chat signup (the separate Business contact email remains optional).
- Test message sending, bounded history loading, block/report controls, and conversation privacy using two accounts.
- Test one-to-one audio and video calls using two physical Android phones on separate networks: permissions, ringing, accept, reject, 45-second unanswered expiry, two-way media, end-call cleanup, chat switching, block behavior, and app background/lock behavior. Record failures by carrier and browser; automated signaling/rules tests do not replace this test.
- Current call transport uses STUN only. Until a TURN relay is configured and tested, calls may fail behind carrier-grade NAT, restrictive Wi-Fi, or firewall rules. Do not advertise calling as universally reliable.
- Incoming call invitations are received only while the recipient has the relevant direct chat open. Background/closed-app incoming-call notifications via FCM are not implemented.
- Verify long messages and narrow screens do not overflow.
- Confirm the compact brand-credit footer appears at the bottom of the standalone Call & Chat page and remains visible when embedded in All-in-One; verify it reads: Made in Pakistan 🇵🇰 | Created by Musharaf Sial | Burewala | 0341xxx4240 | RoGo Call & Chat.
- Confirm the country selector displays the flag, calling code, and country name (for example, 🇵🇰 +92 Pakistan); Pakistan is the default.
- Enter a Pakistani national-format number including its leading zero (for example, 03416994240) and confirm the app converts it to E.164 only when sending SMS.
- After a successful SMS send, verify the resend control counts down for 30 seconds and the in-app OTP entry countdown runs for two minutes; expired code entry is cleared and disabled until a new code is requested.
- Note: the two-minute cutoff is enforced by the app UI; Firebase controls the underlying SMS verification-code validity on its service.
- Browser WebRTC audio/video calling is experimental and foreground-only; it is not yet production-ready. TURN relay, FCM background calls, and two-device QA are release blockers. Offline mesh is not implemented.

## Release gate
Record device model, OS, browser version, account role, test date, and pass/fail for every scenario. Fix blocking issues before production. Keep PR #42 Draft and do not merge or deploy without the owner's explicit approval.
