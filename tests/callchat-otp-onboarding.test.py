from pathlib import Path
import json
import re

page = Path("public/callchat.html").read_text(encoding="utf-8")
onboarding = Path("public/callchat-onboarding.js").read_text(encoding="utf-8")
worker = Path("public/sw.js").read_text(encoding="utf-8")
rules = Path("firestore.rules").read_text(encoding="utf-8")

checks = {
    "Call & Chat begins with Get Started": 'id="callGetStartedButton"' in page and 'id="callGetStarted"' in page,
    "Phone signup is the only new-account method": 'id="phoneSignup" hidden' in page and 'id="emailSignup" hidden' in page,
    "Get Started opens phone signup and hides Gmail": "emailForm.hidden = true" in onboarding and "phoneForm.hidden = false" in onboarding,
    "phone selector shows only one flag and keeps number field full width": "option.textContent=flag;" in page and "option.textContent=flag+' '+item.dialCode;" not in page and "option.setAttribute('aria-label',item.name);" in page and "option.title=item.name+' '+item.dialCode;" not in page and 'autocomplete="off"' in page and "grid-template-columns:58px minmax(0,1fr)" in page and "height:56px" in page,
    "new signup exposes one phone field and OTP digits": 'id="phoneNumber"' in page and 'id="phoneOtpBoxes"' in page and 'id="callContactPhone"' not in page,
    "OTP boxes strip non-digits correctly for typing and paste": r"replace(/\D/g" in page,
    "frontend sends Firebase SMS with phone auth": "signInWithPhoneNumber(auth,fullPhone,phoneVerifier)" in page and "new RecaptchaVerifier(auth,'recaptcha-container'" in page,
    "profile requires verified Firebase phone number": "typeof user.phoneNumber!=='string'" in page and "const phone=user.phoneNumber" in page,
    "verified phone is not entered twice": 'id="callContactPhone"' not in page and 'id="verifiedCallPhone"' in page,
    "new signup does not require a password": "createUserWithEmailAndPassword(auth,credentials.email,credentials.password)" not in page,
    "30-second resend and two-minute expiry are enforced": "phoneResendUntil=Date.now()+30000" in page and "phoneOtpExpiresAt=Date.now()+120000" in page,
    "OTP errors are announced in visible phone status": "function signupStatus(message){$('phoneSignupStatus').textContent=message}" in page,
    "profile access is based on verified phone auth": "user.phoneNumber" in page and "$('callProfileStep').hidden=profile.exists()" in page,
    "KYC remains locked": 'id="rogoKycPanel"' in page and 'disabled aria-disabled="true"' in page,
    "compact brand credit footer appears": 'class="rogo-brand-footer"' in page and "Made in Pakistan 🇵🇰 | Created by Musharaf Sial | Burewala | 0341xxx4240 | RoGo Call &amp; Chat" in page,
    "service worker cache version is refreshed": "rogo-shell-v97" in worker,
    "verified phone is saved without duplicate contact field": "phoneE164:phone" in page and "callContactPhone" not in page,
    "Firestore OTP collection remains protected by default deny rules": "match /{document=**}{allow read,write:if false;}" in rules,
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
    raise SystemExit("Call & Chat free email-link onboarding audit failed: " + ", ".join(failed))
print("Call & Chat free email-link onboarding audit passed.")
