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

## Local tests and current coverage
Run `npm install` and `npm test` from this directory. The Worker suite checks Pakistani number normalization, six-digit OTP generation, origin/method/content-type/body validation, oversized requests, missing configuration, and safe handling of unknown endpoints. It also uses an in-memory D1-compatible test double to exercise the OTP request → verify → proof consume lifecycle, resend cooldown, five-attempt limit, and one-time proof replay rejection; SMS delivery and Firebase signing are stubbed or locally key-tested, not connected to live services. Concurrent D1 rate-limit behavior, the real SMS provider, Cloudflare D1, and Firebase custom-token exchange against the live project remain release gates.

## Phone sign-in integration status — code connected, backend not live
The PR #42 Call & Chat page contains an opt-in client bridge for these endpoints. It activates only when the hosting page defines `window.ROGO_OTP_API` as the deployed HTTPS Worker base URL. Until that URL is configured and the Worker secrets, D1 database and Firebase service account are deployed, the app continues using its existing Firebase Phone Auth flow. A code change alone is not proof of live SMS delivery.

`/otp/consume` atomically consumes the short-lived proof and returns a Firebase custom token signed with the service-account key. The browser signs in with Firebase `signInWithCustomToken`; it never receives the service-account key. Phone-derived Firebase UIDs are deterministic. The token carries `phone_verified` and `phone_e164` as top-level developer claims, which become custom claims in the Firebase ID token. This still requires Cloudflare secrets, the D1 migration, a configured Worker URL, deployed end-to-end tests, and real SMS delivery verification before production use.

## Firebase Authentication domain requirement

The latest Firebase Hosting preview job completed, but Firebase CLI warned that it could not add the preview channel hostname to Firebase Authentication's authorized domains. Before testing Firebase phone/custom-token sign-in from a preview, ensure the exact page origin is present under Firebase Console → Authentication → Settings → Authorized domains. For the current PR #42 preview, the origin is `https://online-rishta-earning--pr-42-syrmypyr.web.app`; preview channel URLs expire and can change, so re-check the current preview hostname each time. The Worker `APP_ORIGIN` must match the exact origin used by the app, including scheme and hostname, with no trailing slash. This is separate from Firebase Hosting deployment success.

## Configure the app bridge
Before enabling Worker-backed OTP, deploy and test this Worker, then define `window.ROGO_OTP_API = 'https://YOUR-WORKER-DOMAIN'` before the Call & Chat Firebase module runs. Do not guess the workers.dev hostname. The bridge uses Worker OTP only for +92 numbers; other country codes continue using Firebase Phone Auth. After the Worker returns a verified custom token, the app signs in with `signInWithCustomToken` and checks the `phone_verified` / `phone_e164` claims for the profile flow. Firestore `callProfiles` rules accept these claims as well as Firebase's built-in phone number claim.

## Security and deployment notes
- Do not expose the service-account private key or SMS Gateway key in the browser or repository.
- Use a dedicated Firebase service account with only the permissions needed to mint custom auth tokens.
- Firebase custom-token sign-in does not automatically set Firebase's built-in `phone_number` provider field; the Worker token includes custom claims `phone_verified` and `phone_e164`. Firestore rules and app authorization must check the intended claims or trusted profile data.
- The Cloudflare Worker URL is intentionally not guessed; configure `window.ROGO_OTP_API` to the actual deployed URL.

## Provider behavior
SMS Gateway accepts a send request asynchronously (HTTP 202 means queued, not delivered). Delivery still depends on the paired Android device, SIM/network, provider credits and polling. The provider key is used only by this Worker.
