from pathlib import Path
import json
import re

page = Path("public/callchat.html").read_text(encoding="utf-8")
onboarding = Path("public/callchat-onboarding.js").read_text(encoding="utf-8")
worker = Path("public/sw.js").read_text(encoding="utf-8")
rules = Path("firestore.rules").read_text(encoding="utf-8")

checks = {
    "Call & Chat begins with Get Started": 'id="callGetStartedButton"' in page and 'id="callGetStarted"' in page,
    "Gmail signup is the only visible new-account method": 'id="emailSignup" hidden' in page and 'id="phoneSignup" hidden' in page,
    "Get Started opens Gmail signup and keeps phone signup hidden": "emailForm.hidden = false" in onboarding and "phoneForm.hidden = true" in onboarding,
    "new signup shows a free email-link flow, not OTP fields": 'id="callSendEmailLink"' in page and 'id="callEmailLinkStatus"' in page and 'id="callSendEmailOtp"' not in page and 'id="callVerifyEmailOtp"' not in page,
    "frontend sends Firebase passwordless email sign-in links": "sendSignInLinkToEmail(auth,email,emailLinkSettings())" in page and "handleCodeInApp:true" in page,
    "frontend completes email-link sign-in and verifies account": "isSignInWithEmailLink(auth,window.location.href)" in page and "signInWithEmailLink(auth,email.trim().toLowerCase(),window.location.href)" in page and "credential.user.emailVerified" in page,
    "email address is remembered locally for same-device link completion": "rogoCallEmailForSignIn" in page and "window.localStorage.removeItem('rogoCallEmailForSignIn')" in page,
    "new signup does not require a password": "createUserWithEmailAndPassword(auth,credentials.email,credentials.password)" not in page,
    "legacy email/password login remains available": "signInWithEmailAndPassword(auth,credentials.email,credentials.password)" in page,
    "legacy unverified accounts retain verification recovery": "sendEmailVerification(auth.currentUser" in page,
    "profile access still checks verified email": "if(!user.emailVerified)" in page and "$('callProfileStep').hidden=profile.exists()" in page,
    "KYC remains locked": 'id="rogoKycPanel"' in page and 'disabled aria-disabled="true"' in page,
    "compact brand credit footer appears": 'class="rogo-brand-footer"' in page and "Made in Pakistan 🇵🇰 | Created by Musharaf Sial | Burewala | 0341xxx4240 | RoGo Call &amp; Chat" in page,
    "service worker cache version is refreshed": "rogo-shell-v90" in worker,
    "OTP cloud functions are not required by the new client": "getFunctions(app,'asia-south1')" not in page and "httpsCallable(functions" not in page,
    "Firestore OTP collection remains protected by default deny rules": "match /{document=**}{allow read,write:if false;}" in rules,
}

country_source = Path("public/country-codes.js").read_text(encoding="utf-8")
match = re.search(r"window\\.ROGO_COUNTRY_CODES\\s*=\\s*(\\[.*\\]);?", country_source)
if not match:
    raise SystemExit("Country-code dataset is missing or malformed")
countries = json.loads(match.group(1))
checks.update({
    "global country data is retained": len(countries) >= 200,
    "Pakistan country data includes +92": any(row.get("iso") == "PK" and "+92" in row.get("codes", []) for row in countries),
    "country ISO codes are unique": len({row.get("iso") for row in countries}) == len(countries),
    "every country has valid name, ISO code, and dial code": all(row.get("name") and re.fullmatch(r"[A-Z]{2}", row.get("iso", "")) and row.get("codes") and all(re.fullmatch(r"\\+[1-9][0-9]{0,6}", code) for code in row["codes"]) for row in countries),
})

failed = [name for name, ok in checks.items() if not ok]
for name, ok in checks.items():
    print(("PASS" if ok else "FAIL") + ": " + name)
if failed:
    raise SystemExit("Call & Chat free email-link onboarding audit failed: " + ", ".join(failed))
print("Call & Chat free email-link onboarding audit passed.")
