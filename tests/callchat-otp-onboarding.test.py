from pathlib import Path

page = Path("public/callchat.html").read_text(encoding="utf-8")
phone_signup = page.split('<section class="card" id="phoneSignup"', 1)[1].split("</section>", 1)[0]
onboarding = Path("public/callchat-onboarding.js").read_text(encoding="utf-8")
checks = {
    "Call & Chat begins with Get Started": 'id="callGetStartedButton"' in page and 'id="callGetStarted"' in page,
    "Call & Chat uses one switch button for Gmail and phone": 'id="toggleAuthMethod"' in page and 'id="chooseEmailAuth"' not in page and 'id="choosePhoneAuth"' not in page,
    "Gmail path requires Firebase email verification": "sendEmailVerification(credential.user)" in page and "reload(user)" in page and "user.emailVerified" in page,
    "Gmail and phone paths share one profile form": "async function refreshCallProfile(user)" in page and "callProfileStep" in page,
    "Call & Chat does not load the shared account gate": 'src="./auth-gate.js"' not in page,
    "Call & Chat hides app panels until onboarding completes": "appSections.forEach(node=>node.hidden=true)" in page and "__rogoCallProfileReady" in page,
    "Call & Chat toggles between the two methods using one button": "addEventListener('click'" in onboarding and "const showingEmail = !emailForm.hidden" in onboarding,
    "Call & Chat account signup does not ask for Gmail or password": 'type="email"' not in phone_signup and 'type="password"' not in phone_signup,
    "country dial-code validation accepts plus-prefixed numbers": "!/^[+][0-9]{1,7}$/.test(dialCode)" in page,
    "one country selector and one phone number field are present without a separate search box": 'id="phoneCountrySelect"' in page and 'id="phoneNumber"' in page and 'id="phoneCountrySearch"' not in page,
    "country dropdown shows flags and dial codes with accessible country names": "option.textContent=flag+' '+item.dialCode" in page and "option.setAttribute('aria-label',item.name+' '+item.dialCode)" in page,
    "phone country code is stored once without a duplicate visible code field": 'id="phoneCountryCode" type="hidden" value="+92" maxlength="8"' in page and 'id="phoneCountrySelected"' not in page,
    "SMS OTP input uses one-time-code autocomplete": 'id="phoneOtp" class="rogo-otp-real-input" type="text" inputmode="numeric" autocomplete="one-time-code"' in page,
    "SMS send and verify controls exist": 'id="sendPhoneCode"' in page and 'id="verifyPhoneCode"' in page,
    "Firebase phone auth uses reCAPTCHA": "new RecaptchaVerifier(auth,'recaptcha-container'" in page,
    "new OTP is sent with Firebase phone auth": "signInWithPhoneNumber(auth,fullPhone,phoneVerifier)" in page,
    "existing email account can link a verified phone": "linkWithPhoneNumber(auth.currentUser,fullPhone,phoneVerifier)" in page,
    "OTP must contain six digits": "!/^\\d{6}$/.test(otp)" in page,
    "international calling code regex accepts plus-prefixed digits": "!/^\\+[1-9][0-9]{0,6}$/.test(code)" in page,
    "number cannot silently change after SMS is sent": "getFullPhone()!==pendingPhoneE164" in page,
    "profile save requires verified phone or verified email": "if(!user||(!user.phoneNumber&&!user.emailVerified))" in page,
    "profile name is validated before save": "name.length<2||name.length>60" in page,
    "profile step is shown after OTP verification": "موبائل نمبر کی کامیابی سے تصدیق ہوگئی۔ پروفائل مکمل کریں۔" in page,
    "resend SMS has a working 30-second cooldown": "Date.now()+30000" in page and "resend.disabled=remaining>0" in page and "sendButton.onclick()" in page,
    "phone example preserves the leading zero": 'placeholder="03416994240"' in page,
    "national phone number drops its trunk zero only for E.164": ".replace(/^0+/, '')" in page and "return code+number" in page,
    "Pakistan is the default country flag and dial code": "options.find(item=>item.iso==='PK'&&item.dialCode==='+92')" in page,
    "OTP expiry countdown is displayed": 'id="phoneOtpExpiry" class="rogo-otp-expiry" role="status" aria-live="polite"' in page and "Date.now()+120000" in page,
    "expired OTP is cleared and cannot be submitted": '$("phoneOtp").value="";otpDigits.forEach(x=>x.value="");$("verifyPhoneCode").disabled=true' in page and "phoneConfirmation=null" in page,
    "OTP expiry timer is cleared after successful verification": "clearPhoneOtpExpiry();otpDigits.forEach(x=>x.value=\"\");resetPhoneCaptcha()" in page,
    "OTP status is accessible": 'id="phoneSignupStatus" role="status" aria-live="polite"' in page,
    "message search includes sender RoGo IDs": "[m.text,m.attachmentName,m.senderUid]" in page,
    "compact brand credit footer appears at the bottom": 'class="rogo-brand-footer"' in page and "Made in Pakistan 🇵🇰 | Created by Musharaf Sial | Burewala | 0341xxx4240 | RoGo Call &amp; Chat" in page,
    "embedded Call & Chat keeps its brand footer": "document.querySelector('footer')?.remove()" not in page,
}

# Validate the actual global country-code data used by the dropdown.
import json
import re
country_source = Path("public/country-codes.js").read_text(encoding="utf-8")
match = re.search(r"window\.ROGO_COUNTRY_CODES\s*=\s*(\[.*\]);?", country_source)
if not match:
    raise SystemExit("Country-code dataset is missing or malformed")
countries = json.loads(match.group(1))
checks.update({
    "global country list contains at least 200 entries": len(countries) >= 200,
    "Pakistan country data includes +92": any(row.get("iso") == "PK" and "+92" in row.get("codes", []) for row in countries),
    "country ISO codes are unique": len({row.get("iso") for row in countries}) == len(countries),
    "every country has a name, ISO code, and dial code": all(row.get("name") and re.fullmatch(r"[A-Z]{2}", row.get("iso", "")) and row.get("codes") and all(re.fullmatch(r"\+[1-9][0-9]{0,6}", code) for code in row["codes"]) for row in countries),
})

failed = [name for name, ok in checks.items() if not ok]
for name, ok in checks.items():
    print(("PASS" if ok else "FAIL") + ": " + name)
if failed:
    raise SystemExit("Call & Chat OTP onboarding audit failed: " + ", ".join(failed))
