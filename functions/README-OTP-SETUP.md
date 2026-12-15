# RoGo Call & Chat email OTP deployment

The Call & Chat signup now calls two Firebase callable functions:

- `sendCallEmailOtp`: sends a six-digit code using Resend.
- `verifyCallEmailOtp`: validates the code, expires it after two minutes, limits guesses to five, and creates a verified Firebase Auth user with a custom token.

## Required one-time provider setup

1. Create a Resend account at https://resend.com/ and add a domain you control.
2. Publish the DNS records Resend provides and wait until the sending domain is verified.
3. Choose a sender address on that verified domain, for example `RoGo Call & Chat <auth@your-domain.example>`. Do not use an address you do not control.
4. Store these values as Firebase Secret Manager secrets; never put them in browser code, GitHub commits, or chat:
   - `RESEND_API_KEY`: the Resend API key.
   - `ROGO_OTP_FROM`: the verified sender identity.
   - `ROGO_OTP_HASH_SECRET`: a newly generated random secret of at least 32 bytes.

The Firebase Functions code uses `defineSecret()` and binds secrets only to the functions that need them.

## Firebase project requirement

Deploying Firebase Cloud Functions requires the Firebase project to be on the Blaze (pay-as-you-go) plan with a linked Cloud Billing account. Function invocations have a no-cost monthly quota, but deployment and other associated Google Cloud resources can still incur charges. Do not upgrade billing unless the project owner explicitly approves it. Set budget alerts before enabling billing.

## Deploy after approval and secrets are configured

From the repository root:

```sh
cd functions
npm install
cd ..
firebase deploy --only functions:sendCallEmailOtp,functions:verifyCallEmailOtp
```

The frontend uses the `asia-south1` Functions region. Hosting preview deployments alone do not deploy these backend functions. Until the functions are deployed and all three secrets are configured, real OTP delivery will not work.

## OTP protections

- Six cryptographically generated digits.
- Two-minute expiration.
- 60-second resend cooldown.
- Maximum five sends per hour per Gmail address.
- Maximum five verification attempts per code.
- Only salted/peppered HMAC digest is stored; plaintext OTP is not stored in Firestore.
- Firestore client access to the OTP collection is denied by the repository's default deny rule.
