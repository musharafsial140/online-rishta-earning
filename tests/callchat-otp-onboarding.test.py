from pathlib import Path
import json
import re
page=Path("public/callchat.html").read_text(encoding="utf-8")
onboarding=Path("public/callchat-onboarding.js").read_text(encoding="utf-8")
rules=Path("firestore.rules").read_text(encoding="utf-8")
checks={
 "Get Started starts the flow":'id="callGetStartedButton"' in page,
 "Existing-account login retains separate Google and Gmail methods":'id="callLoginGoogle"' in page and 'id="callLoginGmail"' in page,
 "New account starts directly with phone verification":"window.__rogoCallAuthIntent='create';window.__rogoCallAuthChosen=false;try{await clearPreviousAccount();render('phone')}" in onboarding,
 "Facebook is marked unavailable until configured":'id="callFacebookSignIn" disabled' in page,
 "Phone signup opens a separate screen":"render('phone')" in onboarding,
 "Call & Chat has only one phone-number input":page.count('type="tel"')==1,
 "Country calling code is hidden, not a second editable phone field":'id="phoneCountryCode" type="hidden"' in page,
 "No police-help, prayer-time, or location UI controls":not any(x in page for x in ['id="police','id="prayer','id="location','پولیس مدد','نماز کے اوقات','Police Help','Prayer Times']),
 "Screen privacy controls disclose browser limitations":"it does not block screenshots" in page and "FLAG_SECURE" in page,
 "Gmail and Google have distinct screens":"callEmailLinkSignup" in onboarding and "callGoogleSignup" in onboarding,
 "SMS OTP send button exists":'id="sendPhoneCode"' in page and "signInWithPhoneNumber(auth,fullPhone,phoneVerifier)" in page,
 "OTP verification precedes profile": "await phoneConfirmation.confirm(otp)" in page and "await refreshCallProfile(credential.user)" in page,
 "Profile has separate name, about, and review screens":all(x in page for x in ['id="callProfileNameStep"','id="callProfileAboutStep"','id="callProfileReviewStep']),
 "Saved Call & Chat profile has a visible summary and edit action": all(x in page for x in ['id="callProfileSummary"','id="savedCallName"','id="savedCallAbout"','id="editCallProfile"']),
 "Profile owner can explicitly remove their avatar": 'id="removeCallAvatar"' in page and "removeCallAvatarRequested=true" in page and "photoPath=''" in page,
 "Avatar replacement revokes old preview URLs": "URL.revokeObjectURL(callAvatarPreviewUrl)" in page,
 "Profile photo path is stored without exposing a public download URL": "photoUrl:'',photoPath" in page and "getDownloadURL(storageRef(storage,savedPhoto))" in page,
 "Profile save preserves original creation time": "previous.exists()?previousData.createdAt:serverTimestamp()" in page,
 "Profile accepts Firebase phone auth or verified SMS Worker claims":"workerPhoneVerified" in page and "phone_verified" in page and "phone_e164" in page,
 "Firestore permits Firebase or trusted Worker phone claims":"request.auth.token.phone_number is string" in rules and "request.auth.token.phone_verified == true && request.auth.token.phone_e164 is string" in rules,
 "Legacy Call profiles may omit optional avatar path":"request.resource.data.get('photoPath', '')" in rules,
  "Call avatar create path rule has a complete extension allowlist":"[.](jpg|png|webp)$'))" in rules,
  "Auto-fill is optional":'id="allowOtpAutofill"' in page and 'id="denyOtpAutofill"' in page and "navigator.credentials.get({otp:{transport:['sms']}" in page,
 "Manual OTP remains available":'id="phoneOtpBoxes"' in page and "خود کوڈ درج کریں" in page,
 "OTP screen is compact on mobile": "#phoneOtpStep.rogo-otp-screen{min-height:0!important}" in page and "#phoneOtpStep .rogo-otp-content{min-height:0;padding:22px 16px 18px}" in page,
 "OTP screen can return to change the phone number": 'id="backToPhoneFromOtp"' in page and "phoneStep').appendChild($('recaptcha-container'))" in page,
 "Account method can be changed from the profile": 'id="backToCallAuthChoicesProfile"' in page and "window.__rogoCallAuthChosen=false" in page,
 "Phone OTP success opens profile after Firebase or Worker confirmation": "window.dispatchEvent(new Event('rogo-call-auth-complete'))" in page and "await phoneConfirmation.confirm(otp)" in page and "callOtpWorker('/otp/verify'" in page and "signInWithCustomToken(auth,consumed.customToken)" in page,
 "Existing sessions do not force a new profile before user choice": "if(!window.__rogoCallAuthChosen&&!profile.exists())" in page,
 "OTP expires after two minutes":"Date.now()+120000" in page,
 "Resend cooldown is thirty seconds":"Date.now()+30000" in page,
 "Worker bridge is opt-in until its deployed URL is configured":"window.ROGO_OTP_API" in page and "callOtpWorker('/otp/request'" in page and "callOtpWorker('/otp/consume'" in page,
 "KYC stays locked":'id="rogoKycPanel"' in page and 'disabled aria-disabled="true"' in page,
 "Brand footer remains without exposing a phone-like number":'class="rogo-brand-footer"' in page and "Made in Pakistan 🇵🇰 | Created by Musharaf Sial | Burewala, Pakistan | RoGo Call &amp; Chat" in page and "0341xxx4240" not in page and "Pvt. Ltd." not in page,
 "Google OAuth remains": "signInWithPopup(auth,rogoGoogleProvider)" in page,
}
country=Path("public/country-codes.js").read_text(encoding="utf-8")
m=re.search(r"window\.ROGO_COUNTRY_CODES\s*=\s*(\[.*\]);?",country)
if not m:raise SystemExit("Country-code dataset missing or malformed")
rows=json.loads(m.group(1))
checks.update({
 "Global country list retained":len(rows)>=200,
 "Pakistan +92 retained":any(x.get("iso")=="PK" and "+92" in x.get("codes",[]) for x in rows),
 "Country ISO codes unique":len({x.get("iso") for x in rows})==len(rows),
 "Country dial codes valid":all(x.get("name") and re.fullmatch(r"[A-Z]{2}",x.get("iso","")) and x.get("codes") and all(re.fullmatch(r"\+[1-9][0-9]{0,6}",c) for c in x["codes"]) for x in rows),
})
failed=[name for name,ok in checks.items() if not ok]
for name,ok in checks.items():print(("PASS" if ok else "FAIL")+": "+name)
if failed:raise SystemExit("Call & Chat onboarding audit failed: "+", ".join(failed))
print("Call & Chat three-stage profile audit passed.")
))" in rules,
 "Firestore rules file has no duplicated trailing fragment":rules.rstrip().endswith("}\n}") and rules.count("rules_version =") == 1,
 "Auto-fill is optional":'id="allowOtpAutofill"' in page and 'id="denyOtpAutofill"' in page and "navigator.credentials.get({otp:{transport:['sms']}" in page,
 "Manual OTP remains available":'id="phoneOtpBoxes"' in page and "خود کوڈ درج کریں" in page,
 "OTP screen is compact on mobile": "#phoneOtpStep.rogo-otp-screen{min-height:0!important}" in page and "#phoneOtpStep .rogo-otp-content{min-height:0;padding:22px 16px 18px}" in page,
 "OTP screen can return to change the phone number": 'id="backToPhoneFromOtp"' in page and "phoneStep').appendChild($('recaptcha-container'))" in page,
 "Account method can be changed from the profile": 'id="backToCallAuthChoicesProfile"' in page and "window.__rogoCallAuthChosen=false" in page,
 "Phone OTP success opens profile after Firebase or Worker confirmation": "window.dispatchEvent(new Event('rogo-call-auth-complete'))" in page and "await phoneConfirmation.confirm(otp)" in page and "callOtpWorker('/otp/verify'" in page and "signInWithCustomToken(auth,consumed.customToken)" in page,
 "Existing sessions do not force a new profile before user choice": "if(!window.__rogoCallAuthChosen&&!profile.exists())" in page,
 "OTP expires after two minutes":"Date.now()+120000" in page,
 "Resend cooldown is thirty seconds":"Date.now()+30000" in page,
 "Worker bridge is opt-in until its deployed URL is configured":"window.ROGO_OTP_API" in page and "callOtpWorker('/otp/request'" in page and "callOtpWorker('/otp/consume'" in page,
 "KYC stays locked":'id="rogoKycPanel"' in page and 'disabled aria-disabled="true"' in page,
 "Brand footer remains without exposing a phone-like number":'class="rogo-brand-footer"' in page and "Made in Pakistan 🇵🇰 | Created by Musharaf Sial | Burewala, Pakistan | RoGo Call &amp; Chat" in page and "0341xxx4240" not in page and "Pvt. Ltd." not in page,
 "Google OAuth remains": "signInWithPopup(auth,rogoGoogleProvider)" in page,
}
country=Path("public/country-codes.js").read_text(encoding="utf-8")
m=re.search(r"window\.ROGO_COUNTRY_CODES\s*=\s*(\[.*\]);?",country)
if not m:raise SystemExit("Country-code dataset missing or malformed")
rows=json.loads(m.group(1))
checks.update({
 "Global country list retained":len(rows)>=200,
 "Pakistan +92 retained":any(x.get("iso")=="PK" and "+92" in x.get("codes",[]) for x in rows),
 "Country ISO codes unique":len({x.get("iso") for x in rows})==len(rows),
 "Country dial codes valid":all(x.get("name") and re.fullmatch(r"[A-Z]{2}",x.get("iso","")) and x.get("codes") and all(re.fullmatch(r"\+[1-9][0-9]{0,6}",c) for c in x["codes"]) for x in rows),
})
failed=[name for name,ok in checks.items() if not ok]
for name,ok in checks.items():print(("PASS" if ok else "FAIL")+": "+name)
if failed:raise SystemExit("Call & Chat onboarding audit failed: "+", ".join(failed))
print("Call & Chat three-stage profile audit passed.")
