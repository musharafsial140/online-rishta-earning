from pathlib import Path
import json
import re

page = Path("public/callchat.html").read_text(encoding="utf-8")
onboarding = Path("public/callchat-onboarding.js").read_text(encoding="utf-8")
worker = Path("public/sw.js").read_text(encoding="utf-8")
rules = Path("firestore.rules").read_text(encoding="utf-8")

checks = {
    "Call & Chat begins with Get Started": 'id="callGetStartedButton"' in page and 'id="callGetStarted"' in page,
    "Gmail magic-link signup is available": "sendSignInLinkToEmail(auth,email,emailLinkSettings())" in page and "signInWithEmailLink(auth,email.trim().toLowerCase(),window.location.href)" in page,
    "Get Started opens Gmail signup and hides phone signup": "emailForm.hidden = false" in onboarding and "phoneForm.hidden = true" in onboarding and "callEmail" in onboarding,
    "Gmail verification is required before profile creation": "user.emailVerified" in page and "user.email.toLowerCase().endsWith('@gmail.com')" in page,
    "Profile creation does not require SMS phone data": "phoneE164:phone" not in page and "verifiedCallPhone" not in page,
    "Profile fields match the Firestore callProfiles allowlist": "uid:user.uid,name,about,photoUrl:''" in page and "request.resource.data.keys().hasOnly(['uid','name','about','photoUrl','status','createdAt','updatedAt'])" in rules,
    "Firestore permits verified email profile creation": "request.auth.token.email_verified == true" in rules,
    "Phone OTP signup is hidden from Get Started": "phoneForm.hidden = true" in onboarding,
    "KYC remains locked": 'id="rogoKycPanel"' in page and 'disabled aria-disabled="true"' in page,
    "compact brand credit footer appears": 'class="rogo-brand-footer"' in page and "Made in Pakistan 🇵🇰 | Created by Musharaf Sial | Burewala | 0341xxx4240 | RoGo Call &amp; Chat" in page,
    "service worker cache version is refreshed": "rogo-shell-v101" in worker,
    "Google sign-in button is available": 'id="callGoogleSignIn"' in page,
    "Google Firebase OAuth provider is imported": "GoogleAuthProvider,signInWithPopup" in page,
    "Google sign-in uses Firebase popup": "signInWithPopup(auth,rogoGoogleProvider)" in page,
    "Google sign-in requires verified Gmail": "result.user.emailVerified" in page and "endsWith('@gmail.com')" in page,
    "Facebook is not falsely exposed before provider credentials exist": 'id="callFacebookSignIn"' not in page,
    "no password is required for new account creation": "createUserWithEmailAndPassword(auth,credentials.email,credentials.password)" not in page,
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
