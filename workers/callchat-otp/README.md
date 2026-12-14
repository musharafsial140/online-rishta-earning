# RoGo Call & Chat OTP backend (Draft)

Cloudflare Worker + D1. This service sends a 6-digit OTP to the registering user's own Pakistani mobile number using the SMS Gateway account. It never sends OTPs to the app owner's number.

## Endpoints
- POST /otp/request { "phone": "03xxxxxxxxx" } — queues SMS; OTP expires in 120 seconds; resend cooldown 30 seconds.
- POST /otp/verify { "phone": "03xxxxxxxxx", "code": "123456" } — max 5 attempts, one-time code; returns a short-lived proof.

## Required Worker secrets / variables
- Secret SMS_GATEWAY_API_KEY — add with `wrangler secret put SMS_GATEWAY_API_KEY`; never commit it.
- Secret OTP_HMAC_SECRET — long random secret; never commit it.
- Secret FIREBASE_CLIENT_EMAIL — service-account email for the Firebase project.
- Secret FIREBASE_PRIVATE_KEY — service-account private key PEM; add securely in Cloudflare, never commit or paste into chat.
- Variable FIREBASE_PROJECT_ID — `online-rishta-earning`.
- Variable APP_ORIGIN — exact deployed RoGo origin, e.g. https://YOUR_PROJECT.web.app (set after confirming Hosting domain).
- D1 binding DB and migration in migrations/0001_init.sql.
- Replace database_id in wrangler.toml with the D1 database id.

## Local tests
Run `npm install` and `npm test` from this directory. Tests cover Pakistan mobile-number normalization and six-digit OTP formatting; they do not replace deployed end-to-end tests.

## Phone sign-in integration
The Call & Chat page now contains the OTP request, verify, and consume flow. After OTP verification, `/otp/consume` atomically consumes the short-lived proof and returns a Firebase custom token signed with the service-account key. The browser signs in with Firebase `signInWithCustomToken`; it never receives the service-account key. Set `window.ROGO_OTP_API` to the deployed Worker base URL before using the page. Phone-derived Firebase UIDs are deterministic. This integration still requires the Cloudflare secrets, D1 migration, a configured Worker URL, and deployed end-to-end tests before production use.

## Security and deployment notes
- Do not expose the service-account private key or SMS Gateway key in the browser or repository.
- Use a dedicated Firebase service account with only the permissions needed to mint custom auth tokens.
- Firebase custom-token sign-in does not automatically set Firebase's built-in `phone_number` provider field; the Worker token includes custom claims `phone_verified` and `phone_e164`. Firestore rules and app authorization must check the intended claims or trusted profile data.
- The Cloudflare Worker URL is intentionally not guessed; configure `window.ROGO_OTP_API` to the actual deployed URL.

## Provider behavior
SMS Gateway accepts a send request asynchronously (HTTP 202 means queued, not delivered). Delivery still depends on the paired Android device, SIM/network, provider credits and polling. The provider key is used only by this Worker.
