from pathlib import Path
import json
import re

page = Path("public/callchat.html").read_text(encoding="utf-8")
onboarding = Path("public/callchat-onboarding.js").read_text(encoding="utf-8")
worker = Path("public/sw.js").read_text(encoding="utf-8")

checks = {
    "Call & Chat begins with Get Started": 'id="callGetStartedButton"' in page and 'id="callGetStarted"' in page,
    "email signup is the only visible registration method": 'id="emailSignup" hidden style="display:none' in page and 'id="phoneSignup" hidden' in page,
    "Get Started opens email signup and keeps phone signup hidden": "emailForm.hidden = false" in onboarding and "phoneForm.hidden = true" in onboarding,
    "new account is created only by the Create Account handler": page.count("$('callEmailCreate').addEventListener('click'") == 1 and page.count("createUserWithEmailAndPassword(auth,credentials.email,credentials.password)") == 1,
    "legacy duplicate account creation listener is removed": "document.getElementById('callEmailCreate').addEventListener" not in page,
    "new account sends Firebase email verification": "sendEmailVerification(result.user" in page,
    "email verification button only reloads and checks the current user": "await reload(auth.currentUser)" in page and "auth.currentUser.emailVerified" in page,
    "verification button does not create a second account": "createUserWithEmailAndPassword" not in page.split("$('callEmailVerified').addEventListener", 1)[1].split("const countryRows", 1)[0],
    "Firebase errors have a safe fallback instead of undefined": "error?.code||''" in page and "emailErrorMessage(e)" in page,
    "login uses Firebase email/password authentication": "signInWithEmailAndPassword(auth,credentials.email,credentials.password)" in page,
    "unverified email cannot access profile creation": "if(!user||!user.emailVerified)" in page and "Gmail کے تصدیقی لنک پر کلک کریں۔" in page,
    "profile phone is contact data without SMS verification": 'id="callContactPhone"' in page and "SMS تصدیق نہیں ہوگی" in page and "اس پر OTP نہیں آئے گا" in page,
    "profile is only opened after Gmail verification": "if(!user.emailVerified)" in page and "$('callProfileStep').hidden=profile.exists()" in page,
    "phone OTP signup is hidden and not offered by Get Started": "phoneForm.hidden = true" in onboarding and "toggleAuthMethod" not in onboarding,
    "password visibility control exists": 'id="togglePasswordVisibility"' in page and "button.textContent=visible?'🙈 چھپائیں':'👁️ دکھائیں'" in page,
    "standalone install button remains beside registration": 'id="installStandaloneApp"' in page and page.index('id="installStandaloneApp"') < page.index('id="callEmailCreate"'),
    "KYC remains locked": 'id="rogoKycPanel"' in page and 'disabled aria-disabled="true"' in page,
    "compact brand credit footer appears": 'class="rogo-brand-footer"' in page and "Made in Pakistan 🇵🇰 | Created by Musharaf Sial | Burewala | 0341xxx4240 | RoGo Call &amp; Chat" in page,
    "service worker cache version is refreshed": "rogo-shell-v88" in worker,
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
    raise SystemExit("Call & Chat Gmail-first onboarding audit failed: " + ", ".join(failed))
print("Call & Chat Gmail-first onboarding audit passed.")
