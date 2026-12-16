from pathlib import Path
import json
import re

page = Path("public/callchat.html").read_text(encoding="utf-8")
onboarding = Path("public/callchat-onboarding.js").read_text(encoding="utf-8")
worker = Path("public/sw.js").read_text(encoding="utf-8")
rules = Path("firestore.rules").read_text(encoding="utf-8")

checks = {
    "Get Started exists": 'id="callGetStartedButton"' in page,
    "Google and Gmail choices are separate": 'id="chooseGoogleSignup"' in page and 'id="chooseGmailSignup"' in page,
    "Facebook is clearly marked unavailable until configured": 'id="callFacebookSignIn" disabled' in page,
    "Get Started shows method choices": "showOnly(choices)" in onboarding,
    "Gmail opens its own form": "showOnly(emailForm)" in onboarding and "callEmailLinkSignup" in onboarding,
    "Phone signup opens its own page": "showOnly(phoneForm)" in onboarding,
    "Phone SMS OTP send button exists": 'id="sendPhoneCode"' in page and "signInWithPhoneNumber(auth,fullPhone,phoneVerifier)" in page,
    "Phone OTP must succeed before profile": "await phoneConfirmation.confirm(otp)" in page and "await refreshCallProfile(credential.user)" in page,
    "Profile is a separate page after phone signup": 'id="callProfileStep" hidden style=' in page and page.index('id="callProfileStep"') > page.index('id="phoneSignup"'),
    "Profile accepts verified email or phone": "user.emailVerified||user.phoneNumber" in page,
    "Firestore permits verified phone or email": "request.auth.token.phone_number is string || request.auth.token.email_verified == true" in rules,
    "Auto-fill requires explicit user choice": 'id="allowOtpAutofill"' in page and 'id="denyOtpAutofill"' in page and "navigator.credentials.get({otp:{transport:['sms']}" in page,
    "Manual OTP entry remains available": 'id="phoneOtpBoxes"' in page and "خود کوڈ درج کریں" in page,
    "OTP expiry is two minutes": "Date.now()+120000" in page,
    "OTP resend cooldown is thirty seconds": "Date.now()+30000" in page,
    "KYC stays locked": 'id="rogoKycPanel"' in page and 'disabled aria-disabled="true"' in page,
    "Brand footer remains": 'class="rogo-brand-footer"' in page and "Made in Pakistan 🇵🇰 | Created by Musharaf Sial | Burewala | 0341xxx4240 | RoGo Call &amp; Chat" in page,
    "Google Firebase OAuth remains": "signInWithPopup(auth,rogoGoogleProvider)" in page,
}
country_source = Path("public/country-codes.js").read_text(encoding="utf-8")
match = re.search(r"window\.ROGO_COUNTRY_CODES\s*=\s*(\[.*\]);?", country_source)
if not match:
    raise SystemExit("Country-code dataset is missing or malformed")
countries = json.loads(match.group(1))
checks.update({
    "Global country data remains": len(countries) >= 200,
    "Pakistan +92 remains": any(row.get("iso") == "PK" and "+92" in row.get("codes", []) for row in countries),
    "Country ISO codes are unique": len({row.get("iso") for row in countries}) == len(countries),
    "Country dial codes are valid": all(row.get("name") and re.fullmatch(r"[A-Z]{2}", row.get("iso", "")) and row.get("codes") and all(re.fullmatch(r"\+[1-9][0-9]{0,6}", code) for code in row["codes"]) for row in countries),
})
failed = [name for name, ok in checks.items() if not ok]
for name, ok in checks.items():
    print(("PASS" if ok else "FAIL") + ": " + name)
if failed:
    raise SystemExit("Call & Chat onboarding audit failed: " + ", ".join(failed))
print("Call & Chat step-by-step onboarding audit passed.")
