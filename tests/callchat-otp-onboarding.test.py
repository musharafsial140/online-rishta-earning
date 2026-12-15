from pathlib import Path
import json
import re

page = Path("public/callchat.html").read_text(encoding="utf-8")
onboarding = Path("public/callchat-onboarding.js").read_text(encoding="utf-8")
worker = Path("public/sw.js").read_text(encoding="utf-8")
backend = Path("functions/index.js").read_text(encoding="utf-8")
rules = Path("firestore.rules").read_text(encoding="utf-8")

checks = {
    "Call & Chat begins with Get Started": 'id="callGetStartedButton"' in page and 'id="callGetStarted"' in page,
    "Gmail signup is the only visible new-account method": 'id="emailSignup" hidden' in page and 'id="phoneSignup" hidden' in page,
    "Get Started opens Gmail signup and keeps phone signup hidden": "emailForm.hidden = false" in onboarding and "phoneForm.hidden = true" in onboarding,
    "Gmail OTP request and verification controls exist": 'id="callSendEmailOtp"' in page and 'id="callVerifyEmailOtp"' in page and 'id="callEmailOtp"' in page,
    "frontend uses the asia-south1 callable functions client": "getFunctions(app,'asia-south1')" in page and "httpsCallable(functions,'sendCallEmailOtp')" in page and "httpsCallable(functions,'verifyCallEmailOtp')" in page,
    "new signup signs in only after OTP using a custom token": "signInWithCustomToken(auth,result.data.customToken)" in page,
    "frontend validates a six-digit OTP": "if(!/^\\d{6}$/.test(otp))" in page,
    "new signup does not create password-based Firebase accounts": "createUserWithEmailAndPassword(auth,credentials.email,credentials.password)" not in page,
    "legacy login remains email/password": "signInWithEmailAndPassword(auth,credentials.email,credentials.password)" in page,
    "new signup uses OTP instead of a Firebase verification link": "sendEmailVerification(result.user" not in page and "signInWithCustomToken(auth,result.data.customToken)" in page,
    "legacy unverified accounts retain verification recovery": "sendEmailVerification(auth.currentUser" in page,
    "profile access still checks verified email": "if(!user.emailVerified)" in page and "emailVerified" in backend and "$('callProfileStep').hidden=profile.exists()" in page,
    "backend exposes both callable OTP functions": "exports.sendCallEmailOtp" in backend and "exports.verifyCallEmailOtp" in backend,
    "backend uses cryptographically random six-digit codes": "randomInt(0, 1000000)" in backend and "padStart(6, '0')" in backend,
    "backend expires OTP after two minutes": "now + 2 * 60 * 1000" in backend,
    "backend enforces resend cooldown and hourly send cap": "now - lastSentAt < 60 * 1000" in backend and "sentCount >= 5" in backend,
    "hourly send limit survives OTP consumption": "callEmailOtpRateLimits" in backend and "tx.set(rateRef" in backend,
    "backend enforces five verification attempts": "Number(data.attempts || 0) >= 5" in backend,
    "backend stores an HMAC digest, not plaintext OTP": "createHmac('sha256'" in backend and "otpHash" in backend,
    "backend sends email through Resend server-side": "https://api.resend.com/emails" in backend and "RESEND_API_KEY.value()" in backend,
    "secrets are bound to the callable functions": "secrets: [RESEND_API_KEY, ROGO_OTP_FROM, ROGO_OTP_HASH_SECRET]" in backend,
    "OTP collection is protected by default deny Firestore rules": "match /{document=**}{allow read,write:if false;}" in rules,
    "KYC remains locked": 'id="rogoKycPanel"' in page and 'disabled aria-disabled="true"' in page,
    "compact brand credit footer appears": 'class="rogo-brand-footer"' in page and "Made in Pakistan 🇵🇰 | Created by Musharaf Sial | Burewala | 0341xxx4240 | RoGo Call &amp; Chat" in page,
    "service worker cache version is refreshed": "rogo-shell-v89" in worker,
}

country_source = Path("public/country-codes.js").read_text(encoding="utf-8")
match = re.search(r"window\.ROGO_COUNTRY_CODES\s*=\s*(\[.*\]);?", country_source)
if not match:
    raise SystemExit("Country-code dataset is missing or malformed")
countries = json.loads(match.group(1))
checks.update({
    "global country data is retained": len(countries) >= 200,
    "Pakistan country data includes +92": any(row.get("iso") == "PK" and "+92" in row.get("codes", []) for row in countries),
    "country ISO codes are unique": len({row.get("iso") for row in countries}) == len(countries),
    "every country has valid name, ISO code, and dial code": all(row.get("name") and re.fullmatch(r"[A-Z]{2}", row.get("iso", "")) and row.get("codes") and all(re.fullmatch(r"\+[1-9][0-9]{0,6}", code) for code in row["codes"]) for row in countries),
})

failed = [name for name, ok in checks.items() if not ok]
for name, ok in checks.items():
    print(("PASS" if ok else "FAIL") + ": " + name)
if failed:
    raise SystemExit("Call & Chat Gmail OTP onboarding audit failed: " + ", ".join(failed))
print("Call & Chat Gmail OTP onboarding audit passed.")
