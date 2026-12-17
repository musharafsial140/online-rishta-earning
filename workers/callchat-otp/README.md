# RoGo Call & Chat OTP backend (Draft)

Cloudflare Worker + D1. This service sends a 6-digit OTP to the registering user's own Pakistani mobile number using the SMS Gateway account. It never sends OTPs to the app owner's number.

## Endpoints
- POST /otp/request { "phone": "03xxxxxxxxx" } — queues SMS; OTP expires in 120 seconds; resend cooldown 30 seconds.
- POST /otp/verify { "phone": "03xxxxxxxxx", "code": "123456" } — max 5 attempts, one-time code; returns a short-lived proof.
- POST /otp/consume { "phone": "03xxxxxxxxx", "proof": "..." } — consumes the proof once and returns a Firebase custom token. Requires the Firebase service-account secrets.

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

## Phone sign-in integration status — not yet connected to PR #42
This Worker exposes the request, verify, and consume endpoints, but the current RoGo Call & Chat onboarding in PR #42 still uses its existing Firebase phone-auth flow. It does **not** call this Worker yet. Do not set `window.ROGO_OTP_API` or describe phone sign-in as Worker-backed until a reviewed integration change is made on the current PR #42 branch and tested end to end.

When integration is implemented, `/otp/consume` will atomically consume the short-lived proof and return a Firebase custom token signed with the service-account key. The browser should sign in with Firebase `signInWithCustomToken`; it must never receive the service-account key. Phone-derived Firebase UIDs are deterministic. The integration still requires Cloudflare secrets, the D1 migration, a configured Worker URL, Firebase claim/rules review, and deployed end-to-end tests before production use.

## Security and deployment notes
- Do not expose the service-account private key or SMS Gateway key in the browser or repository.
- Use a dedicated Firebase service account with only the permissions needed to mint custom auth tokens.
- Firebase custom-token sign-in does not automatically set Firebase's built-in `phone_number` provider field; the Worker token includes custom claims `phone_verified` and `phone_e164`. Firestore rules and app authorization must check the intended claims or trusted profile data.
- The Cloudflare Worker URL is intentionally not guessed; configure `window.ROGO_OTP_API` to the actual deployed URL.

## Provider behavior
SMS Gateway accepts a send request asynchronously (HTTP 202 means queued, not delivered). Delivery still depends on the paired Android device, SIM/network, provider credits and polling. The provider key is used only by this Worker.
