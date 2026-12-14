# RoGo Call & Chat OTP backend (Draft)

Cloudflare Worker + D1. This service sends a 6-digit OTP to the registering user's own Pakistani mobile number using the SMS Gateway account. It never sends OTPs to the app owner's number.

## Endpoints
- POST /otp/request { "phone": "03xxxxxxxxx" } — queues SMS; OTP expires in 120 seconds; resend cooldown 30 seconds.
- POST /otp/verify { "phone": "03xxxxxxxxx", "code": "123456" } — max 5 attempts, one-time code; returns a short-lived proof.

## Required Worker secrets / variables
- Secret SMS_GATEWAY_API_KEY — add with `wrangler secret put SMS_GATEWAY_API_KEY`; never commit it.
- Secret OTP_HMAC_SECRET — long random secret; never commit it.
- Variable APP_ORIGIN — exact deployed RoGo origin, e.g. https://YOUR_PROJECT.web.app (set after confirming Hosting domain).
- D1 binding DB and migration in migrations/0001_init.sql.
- Replace database_id in wrangler.toml with the D1 database id.

## Local tests\nRun `npm install` and `npm test` from this directory. Tests cover Pakistan mobile-number normalization and six-digit OTP formatting; they do not replace deployed end-to-end tests.\n\n## Important integration gate
This backend is not yet wired into the Call & Chat registration flow. The current app uses Firebase Authentication and Firestore rules. A returned proof must be consumed by a trusted server-side account-creation/authentication endpoint before a phone is treated as authenticated; a browser-only flag or client-written Firestore field is NOT secure. Do not deploy this Worker as a complete phone-auth solution until that integration and automated tests are completed.

## Provider behavior
SMS Gateway accepts a send request asynchronously (HTTP 202 means queued, not delivered). Delivery still depends on the paired Android device, SIM/network, provider credits and polling. The provider key is used only by this Worker.
