from pathlib import Path
import re

ROOT = Path("public")
onboarding = (ROOT / "rishta-onboarding.js").read_text(encoding="utf-8")
language = (ROOT / "language.js").read_text(encoding="utf-8")
rishta = (ROOT / "rishta.html").read_text(encoding="utf-8")
worker = (ROOT / "sw.js").read_text(encoding="utf-8")

# First-run screen must be added before the app is locked, with a real Get Started control.
assert "welcome.id = 'rishtaWelcome'" in onboarding
assert 'id="rishtaGetStarted"' in onboarding
assert "main.classList.add('rogo-start-locked')" in onboarding
assert "main.classList.remove('rogo-start-locked')" in onboarding

# Unlock the form synchronously before requesting location; network/permission must never gate entry.
start_handler = onboarding.split("start.addEventListener('click'", 1)[1].split("});", 1)[0]
assert start_handler.index("main.classList.remove('rogo-start-locked')") < start_handler.index("void locate(")
assert "getCurrentPosition" in onboarding and "timeout: 12000" in onboarding
assert "if (!navigator.geolocation) return reject" in onboarding
assert "catch (error)" in onboarding and "manually" in onboarding

# Location is a user choice, coordinates are disclosed, and a website never tries to toggle device GPS.
assert "navigator.geolocation.getCurrentPosition" in onboarding
assert "OpenStreetMap" in onboarding
assert "enableHighAccuracy: false" in onboarding
assert "setIfBlank('country'" in onboarding and "setIfBlank('province'" in onboarding
assert "setIfBlank('district'" in onboarding and "setIfBlank('city'" in onboarding
assert "setIfBlank('adda'" in onboarding and "setIfBlank('chak'" in onboarding
assert "Use My Current Location" in onboarding
assert "sessionStorage.setItem('rogoRishtaSuggestedLocation'" in onboarding
assert "rogoRishtaSuggestedLocation" in onboarding

# Only Urdu and English may be offered in the visible language selector.
match = re.search(r"const\s+langs\s*=\s*\[([^\]]+)\]", language)
assert match, "Language selector list was not found"
assert re.findall(r"['\"]([^'\"]+)['\"]", match.group(1)) == ["ur", "en"]
# The current shared language control is the hub's existing toggle button;
# language.js deliberately avoids injecting a duplicate selector.
assert "function addSelector()" in language
assert "document.getElementById('languageToggle')" in language
assert "legacy.addEventListener('click'" in language
assert "applyLanguage(current==='ur'?'en':'ur')" in language

# The onboarding script and the updated cache shell must ship together.
assert "/rishta-onboarding.js" in worker
assert re.search(r"const CACHE_NAME\s*=\s*['\"]rogo-shell-v\d+['\"]", worker)
assert "id=\"country\"" in rishta and "id=\"city\"" in rishta
# Worldwide profile country selector must load the shared country metadata before onboarding.
assert 'src="country-codes.js"' in rishta
assert "populateCountryOptions()" in onboarding
assert "flagEmoji(country.iso)" in onboarding
assert "flagEmoji(key)" not in onboarding
assert "countrySearch" in onboarding
assert 'id="showAccountPanel"' in rishta
assert '<section class="card rogo-auth-card" id="account" hidden>' in rishta
assert "Andhra Pradesh" in rishta and "گلگت بلتستان" in rishta
assert "آپ بغیر لاگ اِن بھی رشتے دیکھ سکتے ہیں" in rishta
assert "pakistan-admin-divisions.json" in rishta

assert "flagEmoji(country.iso)" in onboarding
assert "flagEmoji(key)" not in onboarding
assert "countrySearch" in onboarding
assert 'id="showAccountPanel"' in rishta
assert '<section class="card rogo-auth-card" id="account" hidden>' in rishta
assert "updateLocationRequirements()" in rishta
assert "southAsia=['PK','IN'].includes(iso)" in rishta
assert "provinceOptions" in rishta and "districtOptions" in rishta and "cityOptions" in rishta
assert "Andhra Pradesh" in rishta and "گلگت بلتستان" in rishta
assert "آپ بغیر لاگ اِن بھی رشتے دیکھ سکتے ہیں" in rishta

assert "window.ROGO_COUNTRY_CODES" in onboarding
assert "select.replaceChildren(fragment)" in onboarding
assert "flagEmoji(country.iso)" in onboarding
assert "flagEmoji(key)" not in onboarding and "countrySearch" in onboarding, "Profile country list must use searchable flags without phone-code clutter"
assert "manuallyEditedLocationFields" in onboarding
assert "if (!applyingAddress) manuallyEditedLocationFields.add(id)" in onboarding
assert "!manuallyEditedLocationFields.has(id)" in onboarding
country_data = (ROOT / "country-codes.js").read_text(encoding="utf-8")
assert len(re.findall(r'"iso":"[A-Z]{2}"', country_data)) >= 190
assert "'/country-codes.js'" in worker

# Lookup and suggestion reads stay bounded as worldwide vocabularies grow.
assert "query(collection(db,'lookupOptions',kind,'items'),limit(500))" in rishta
assert "where('uid','==',currentUser.uid),limit(100)" in rishta
assert "function refreshScopedOptions" in rishta
assert "limit(500)));return snap.docs.some" in rishta


print("RoGo Rishta audit passed: searchable flag countries, Pakistan/India regions, optional login gate, instant entry, and offline shell.")

# Email sign-up sends a verification link and profile submission requires verified email.
rishta_script = rishta[rishta.index("<script type=\"module\">"):]
assert "sendEmailVerification" in rishta_script
assert "await sendEmailVerification(credential.user)" in rishta_script
assert "await reload(currentUser)" in rishta_script
assert "!currentUser.emailVerified" in rishta_script

# Phone OTP must link to the same email account, never replace it with phone-only sign-in.
assert "linkWithPhoneNumber" in rishta_script
assert "new RecaptchaVerifier(auth,'rishtaPhoneRecaptcha'" in rishta_script
assert "rishtaPhoneConfirmation.confirm(code)" in rishta_script
assert "phoneOtpControls" in rishta_script and "verifyPhoneOtp" in rishta_script
assert "signInWithPhoneNumber" not in rishta_script
