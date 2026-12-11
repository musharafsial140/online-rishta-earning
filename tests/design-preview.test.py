from html.parser import HTMLParser
from pathlib import Path
import json

ROOT = Path("public")
PAGES = {
    "RoGo Rishta App": "rishta.html",
    "RoGo Earning App": "earning.html",
    "RoGo Video App": "video.html",
    "RoGo Call &amp; Chat": "callchat.html",
}

class PreviewAudit(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.buttons = []
        self.headings = 0
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "a":
            self.links.append(attrs.get("href", ""))
        if tag == "button":
            self.buttons.append(attrs)
        if tag in ("h1", "h2"):
            self.headings += 1

page = ROOT / "design-preview.html"
source = page.read_text(encoding="utf-8")
audit = PreviewAudit()
audit.feed(source)
for name, target in PAGES.items():
    assert target in audit.links, f"Missing app link: {target}"
    assert (ROOT / target).is_file(), f"Missing app page: {target}"
assert "چاروں ایپس کا ابتدائی ڈیزائن پری ویو" in source
assert "حقیقی کمائی یا ادائیگی ظاہر نہیں کی جا رہی" in source
assert "براہِ راست MP4/WebM اپلوڈ" in source
assert "کال فیچر ابھی فعال نہیں" in source
assert "مرکزی ڈیش بورڈ پر واپس جائیں" in source
assert not audit.buttons, "Preview must not show inert buttons as working controls"
print("RoGo design preview audit passed: all four app links/pages, honest feature labels, and no fake active controls.")

# Dashboard routing, install manifests, and offline shell assets.
home = (ROOT / 'index.html').read_text(encoding='utf-8')
# The four service cards should all open within the one All-in-One dashboard.
assert 'data-open-app="rishta"' in home, 'Rishta card must open in the central dashboard'
assert 'data-open-app="earning"' in home, 'Earning card must open in the central dashboard'
assert 'data-open-app="video"' in home, 'Video card must open in the central dashboard'
assert 'data-open-app="callchat"' in home, 'Call & Chat card must open in the central dashboard'
assert 'id="backToDashboard"' in home, 'Embedded apps must offer a return to the single dashboard'

for target in ['design-preview.html', 'rishta.html', 'earning.html', 'video.html', 'callchat.html']:
    assert target in home, 'Dashboard is missing route: ' + target
assert r'\n' not in home, 'Dashboard contains literal escaped newline text'

import json
for app_page, manifest_name in [
    ('index.html', 'manifest.webmanifest'),
    ('rishta.html', 'manifest-rishta.webmanifest'),
    ('earning.html', 'manifest-earning.webmanifest'),
    ('video.html', 'manifest-video.webmanifest'),
    ('callchat.html', 'manifest-callchat.webmanifest'),
]:
    page_html = (ROOT / app_page).read_text(encoding='utf-8')
    assert manifest_name in page_html, 'Missing install manifest link: ' + app_page
    manifest = json.loads((ROOT / manifest_name).read_text(encoding='utf-8'))
    assert manifest.get('start_url'), 'Missing start_url: ' + manifest_name
    assert manifest.get('display') in ('standalone', 'minimal-ui'), 'Invalid display: ' + manifest_name
    for icon in manifest.get('icons', []):
        icon_path = ROOT / icon['src'].lstrip('/')
        assert icon_path.is_file(), 'Missing icon: ' + str(icon_path)

worker = (ROOT / 'sw.js').read_text(encoding='utf-8')
for shell in ['/', '/index.html', '/rishta.html', '/earning.html', '/video.html', '/callchat.html', '/design-preview.html']:
    assert "'" + shell + "'" in worker or '"' + shell + '"' in worker, 'Offline shell missing: ' + shell
print('RoGo routing/install/offline shell audit passed.')

# All-in-One is the single home dashboard; each service also has its own installable entry point.
dashboard = home
assert dashboard.count('id="services"') == 1, 'There must be one central services dashboard'
assert 'id="installCenter"' in dashboard and 'id="installAllInOne"' in dashboard, 'All-in-One install entry is missing'
assert 'id="backToDashboard"' in dashboard, 'Embedded app workspace must return to the central dashboard'
for standalone_page, install_control, manifest_name, expected_start in [
    ('rishta.html', 'installRishta', 'manifest-rishta.webmanifest', '/rishta.html'),
    ('earning.html', 'installStandaloneApp', 'manifest-earning.webmanifest', '/earning.html'),
    ('video.html', 'installStandaloneApp', 'manifest-video.webmanifest', '/video.html'),
    ('callchat.html', 'installStandaloneApp', 'manifest-callchat.webmanifest', '/callchat.html'),
]:
    standalone_html = (ROOT / standalone_page).read_text(encoding='utf-8')
    assert f'id="{install_control}"' in standalone_html, f'{standalone_page} must expose its own install control'
    standalone_manifest = json.loads((ROOT / manifest_name).read_text(encoding='utf-8'))
    assert standalone_manifest.get('start_url') == expected_start, f'{manifest_name} must launch its own app page'
main_manifest = json.loads((ROOT / 'manifest.webmanifest').read_text(encoding='utf-8'))
assert main_manifest.get('start_url') == '/' and main_manifest.get('scope') == '/', 'All-in-One must launch the central dashboard'
assert all(item.get('url') in ['/rishta.html', '/earning.html', '/video.html', '/callchat.html'] for item in main_manifest.get('shortcuts', [])), 'All-in-One shortcuts must point to the four standalone services'
assert len(main_manifest.get('shortcuts', [])) == 4, 'All-in-One must expose all four service shortcuts'
print('RoGo All-in-One + standalone install audit passed.')
# Registration screen structure and accessible account actions.
account_html = (ROOT / 'index.html').read_text(encoding='utf-8')
account_js = (ROOT / 'app.js').read_text(encoding='utf-8')
account_css = (ROOT / 'styles.css').read_text(encoding='utf-8')
for element_id in ['account', 'email', 'password', 'signup', 'login', 'logout', 'authMsg', 'togglePassword', 'resetPassword']:
    assert account_html.count('id="' + element_id + '"') == 1, 'Registration page element missing or duplicated: ' + element_id
assert 'sendPasswordResetEmail' in account_js, 'Password reset is not connected to Firebase Auth'
assert "$('resetPassword')?.addEventListener" in account_js, 'Password reset button has no handler'
assert 'passwordToggle?.addEventListener' in account_js, 'Password visibility button has no handler'
assert '.account-layout' in account_css and '@media(max-width:720px)' in account_css, 'Responsive account layout styles are missing'
assert 'createUserWithEmailAndPassword' in account_js and 'signInWithEmailAndPassword' in account_js, 'Existing Firebase sign-up/login flow missing'
assert "$('password').setAttribute('autocomplete', 'new-password')" in account_js, 'Signup should suggest a new password to password managers'
assert "$('password').setAttribute('autocomplete', 'current-password')" in account_js, 'Login should suggest the saved password to password managers'
assert 'function validateAccountFields()' in account_js, 'Account form validation helper is missing'
assert 'emailField.checkValidity()' in account_js and 'emailField.reportValidity()' in account_js, 'Email format validation is missing'
assert 'passwordField.value.length < 6' in account_js, 'Password minimum length validation is missing'
assert 'passwordField.value.length > 15' in account_js, 'Password maximum length validation is missing'
assert 'maxlength="15"' in account_html and 'minlength="6"' in account_html, 'Password input length limits are missing'

assert "button.disabled = true;" in account_js, 'Auth duplicate-submit protection is missing'
assert "button.disabled = !!user;" in account_js, 'Auth button state is not restored after request'
assert "$('signup').hidden = !!user;" in account_js and "$('logout').hidden = !user;" in account_js, 'Signed-in account actions are not toggled'


assert "let signupNotice = 'اکاؤنٹ بن گیا ہے۔ RoGo میں خوش آمدید!';" in account_js, 'All-in-One must preserve successful account creation when optional phone saving fails'
assert "catch (phoneSaveError)" in account_js and "say('authMsg', signupNotice)" in account_js, 'All-in-One must report private phone-save failure without misreporting account creation'
rishta_phone_source = (ROOT / 'rishta.html').read_text(encoding='utf-8')
assert "signupNotices.push('موبائل نمبر محفوظ نہیں ہو سکا" in rishta_phone_source, 'Standalone Rishta must preserve successful account creation when private phone saving fails'
assert "message('authMsg',signupNotices.length?'اکاؤنٹ بن گیا۔ '" in rishta_phone_source, 'Standalone Rishta must preserve phone-save and invite warnings after account creation'
assert rishta_phone_source.index('uploaded.push(attachment)') < rishta_phone_source.index('await uploadBytes(object,file') < rishta_phone_source.index('attachment.url=await getDownloadURL(object)'), 'Rishta report screenshots must be tracked before upload so failed URL retrieval can clean up the uploaded file'

print('RoGo registration screen audit passed.')

# Global phone picker: searchable world flags/calling codes, compact selected state,
# Pakistan-only SIM selection, and matching standalone Rishta registration.
rishta_phone_source = (ROOT / 'rishta.html').read_text(encoding='utf-8')
for page_source, label in [(account_html, 'All-in-One'), (rishta_phone_source, 'standalone Rishta')]:
    for element_id in ['phoneCountryCode', 'phoneCountryTrigger', 'phoneCountryFlag', 'phoneCountryDial', 'phoneCountryMenu', 'phoneCountrySearch', 'phoneCountryOptions', 'phoneNumber', 'phoneNetworkPicker', 'phoneNetworkSelect']:
        assert f'id="{element_id}"' in page_source, f'{label} phone selector is missing {element_id}'
    for network in ['Jazz', 'Zong', 'Telenor', 'Ufone', 'SCOM', 'Onic']:
        assert f'value="{network}"' in page_source, f'{label} SIM list is missing {network}'
assert 'getCountries()' in account_js and 'getCountryCallingCode(country)' in account_js, 'All-in-One must load the international country list and dial codes'
assert 'countryFlagEmoji' in account_js and 'initializeRoGoCountryPicker' in account_js, 'All-in-One must render country flags and compact dropdown'
assert "selectedOptions[0]?.dataset.dialCode" in account_js, 'All-in-One must preserve unique country selection when dial codes are shared'
assert "phoneNetworkPicker.hidden = $('phoneCountryCode')?.selectedOptions[0]?.dataset.dialCode !== '+92'" in account_js, 'Pakistani SIM selector must be visible for the initial Pakistan selection'
assert '.rogo-country-option-name' in account_css and '.rogo-country-trigger' in account_css, 'Country names and selected flag/code need compact styles'
assert 'getCountries()' in rishta_phone_source and 'getCountryCallingCode(country)' in rishta_phone_source, 'Standalone Rishta must use the global country list'
assert 'phoneE164:fullE164' in rishta_phone_source and 'phoneNetwork:' in rishta_phone_source, 'Standalone Rishta must save the optional phone and Pakistani SIM selection privately'
assert 'sendPasswordResetEmail' in rishta_phone_source and 'id="resetPassword"' in rishta_phone_source, 'Standalone Rishta must provide password reset'
assert 'id="phoneCountryMenu"' in rishta_phone_source, 'Standalone Rishta country picker menu is missing'
print('RoGo international phone registration audit passed.')
# Rishta supports global free-text region/district/city fields; local Adda/village details are optional.
rishta = (ROOT / 'rishta.html').read_text(encoding='utf-8')
search = (ROOT / 'search.html').read_text(encoding='utf-8')
assert '<input id="country"' in search and '<input id="province"' in search, 'Detailed Rishta search must use global country and region text filters'
assert "matches(window.rogoCountryName?.(p.country)||p.country,f.country)" in search and 'f.country||f.province' in search, 'Detailed Rishta search must filter profiles by country and region'
for field in ['province', 'district', 'city', 'chak', 'education', 'profession']:
    assert f'id="{field}"' in rishta, f'rishta is missing {field}'
assert '<input id="province" maxlength="80" required' in rishta and '<input id="district" maxlength="80" required' in rishta, 'Rishta region and district must support worldwide free-text locations'
assert '<input id="city" maxlength="80" required' in rishta and 'populateProfileCountries()' in rishta and 'getCountries()' in rishta, 'Rishta must support global countries and free-text city locations'
assert 'id="filterCountry"' in rishta and "profile.country||''" in rishta, 'Approved Rishta directory must filter global profiles by country'
locations = json.loads((ROOT / 'data' / 'pakistan-admin-divisions.json').read_text(encoding='utf-8'))
assert len(locations['provinces']) == 7 and sum(len(p['districts']) for p in locations['provinces']) == 160 and sum(len(d['tehsils']) for p in locations['provinces'] for d in p['districts']) == 577, 'Pakistan master location list must contain all provinces, districts, and tehsils'
assert 'list="addaOptions"' in rishta and 'id="addaOptions"' in rishta and 'list="chakOptions"' in rishta and 'id="chakOptions"' in rishta, 'Adda and village fields must support suggestions and custom entry'
assert 'علاقہ / محلہ (اختیاری)' in rishta and 'گاؤں / مقامی علاقہ (اختیاری)' in rishta, 'Local settlement fields must be optional for worldwide profiles';
assert 'id="photoUrl"' not in rishta and 'blueTickProfileArea' not in rishta and 'openBlueTickRequest' not in rishta, 'Rishta registration must not show HTTPS photo URL or Blue Tick controls'
assert 'id="qualificationFile"' in rishta and 'ڈگری / سرٹیفکیٹ اپلوڈ کریں (اختیاری' in rishta, 'Qualification upload must remain optional'
assert 'id="rishtaReportCategory"' in rishta and 'words>150' in rishta and 'id="rishtaReportScreenshots"' in rishta and 'id="rishtaReportVideo"' in rishta, 'Registration report must include one-tap category, 150-word text, screenshots and short video'
assert "saveProfessionOption(d.profession)" in rishta and "suggestLookup('castes'" in rishta and "suggestLookup('addas'" in rishta and "suggestLookup('villages'" in rishta, 'New profession, caste, adda and village values must enter their intended lists or approval queue'
assert 'lookupSuggestionQueue' in (ROOT / 'dashboard.html').read_text(encoding='utf-8'), 'Owner dashboard must expose the lookup approval queue'
assert 'required aria-describedby="profileMsg"' in rishta.split('id="age"', 1)[1].split('</select>', 1)[0], 'Age must be required and selected from its list'
assert 'id="education"' in rishta and 'value="پی ایچ ڈی"' in rishta and 'value="پرائمری"' in rishta, 'Education list must include school through postgraduate choices'
for field in ['district', 'tehsil', 'city', 'education', 'profession']:
    assert f'id="{field}"' in search, f'search is missing {field}'
    assert f'list="{field}Options"' in search, f'search {field} must support suggestions and custom typing'
for options in ['districtOptions', 'tehsilOptions', 'cityOptions', 'educationOptions', 'professionOptions']:
    assert f'id="{options}"' in search, f'search is missing {options}'
assert 'matches(p.education,f.education)' in search and 'matches(p.profession,f.profession)' in search
assert 'f.chak||' in search.split('const hasTextFilter=Boolean(', 1)[1].split(');', 1)[0], 'Chak-only searches must continue through bounded pages'
assert "'chak'" in search.split("$('clearFilters').onclick", 1)[1].split('};', 1)[0], 'Clear-filters handler must reset chak'
print('RoGo easy-entry audit passed: dependent location selectors, required chak and full education list.')


assert 'id="clearFilters"' in search, 'Search page must provide a one-tap clear-filters control'
assert "$('clearFilters').onclick" in search, 'Clear-filters control must reset all profile filters and reload results'
for field in ['province', 'district', 'tehsil', 'city', 'chak', 'education', 'profession', 'gender']:
    assert field in search.split("$('clearFilters').onclick", 1)[1].split("};", 1)[0], f'Clear-filters handler must include {field}'
print('RoGo search usability audit passed: one-tap filter reset is wired.')


# Earning and media screens must describe unavailable financial/media capabilities honestly.
earning = (ROOT / 'earning.html').read_text(encoding='utf-8')
video = (ROOT / 'video.html').read_text(encoding='utf-8')
callchat = (ROOT / 'callchat.html').read_text(encoding='utf-8')
assert 'id="withdraw" disabled' in earning, 'Withdrawals must remain disabled until secure payout integration is ready'
assert 'فی الحال رقم نکلوانے کی نئی درخواستیں بند ہیں' in earning, 'Earning page must disclose that withdrawals are not active'
assert 'video-studio.js' in video, 'RoGo Video must load its native upload studio'
studio = (ROOT / 'video-studio.js').read_text(encoding='utf-8')
for feature in ['uploadBytesResumable', 'getStorage', 'videoUploads/', 'video/mp4', 'video/webm', '250 * 1024 * 1024', "status: 'pending'", "uploadState: 'ready'"]:
    assert feature in studio, 'Native video upload feature missing: ' + feature
assert 'getDownloadURL' in studio and "where('status', '==', 'approved')" in studio, 'Public video playback must be approval-gated'
for feature in ['getBlob', 'videoChannels', 'subscribers', 'likes', 'comments', 'limit(20)', 'startAfter', 'applyVideoFilters', 'مزید ویڈیوز دیکھیں']:
    assert feature in studio, 'RoGo creator feature missing: ' + feature
video_admin = (ROOT / 'video-admin.html').read_text(encoding='utf-8')
assert "v.videoType==='upload'" in video_admin and 'getDownloadURL' in video_admin, 'Admin must preview uploaded videos before approval'
firestore_rules = (ROOT.parent / 'firestore.rules').read_text(encoding='utf-8')
storage_rules = (ROOT.parent / 'storage.rules').read_text(encoding='utf-8')
assert "request.resource.data.videoType == 'upload'" in firestore_rules, 'Firestore must accept native uploads only'
assert "postData().status == 'approved'" in storage_rules, 'Storage reads must require admin approval'
assert 'firestore.get(/databases/(default)/documents/videoPosts/$(postId))' in storage_rules, 'Storage rules must check Firestore moderation state'
assert 'آڈیو/ویڈیو کال' in callchat or 'آڈیو کال' in callchat, 'Call & Chat page must clearly describe current calling limitation'
print('RoGo honest-capability audit passed.')

# Call & Chat must expose the signed-in user's own UID with a safe copy fallback.
assert 'id="myUid" readonly' in callchat, 'Call & Chat must show the signed-in user UID as read-only'
assert 'id="copyMyUid"' in callchat, 'Call & Chat must provide an own-UID copy control'
assert 'id="uidStatus"' in callchat, 'UID copy feedback must be announced accessibly'
assert "$('myUid').value=u.uid" in callchat, 'Signed-in user UID must populate after authentication'
assert "$('copyMyUid').disabled=false" in callchat, 'UID copy must become available after sign-in'
assert "navigator.clipboard.writeText(value)" in callchat, 'UID copy must use the browser clipboard when available'
assert "$('myUid').select()" in callchat, 'UID copy must provide a manual selection fallback'
assert "UID کاپی ہو گیا" in callchat and "UID منتخب کر دیا ہے" in callchat, 'UID copy outcomes must be explained to the user'
assert "$('send').disabled=false;unsub=onSnapshot" in callchat, 'Opening a new chat must re-enable sending after leaving a blocked conversation.'
assert "$('send').disabled=true;show('گفتگو کے لیے پہلے ہوم پیج سے لاگ اِن کریں۔')" in callchat, 'Message sending must remain disabled while signed out.'
print('RoGo Call & Chat UID sharing audit passed.')

# Blue Tick approvals must activate the verified badge atomically for Rishta profiles only.
blue_tick_admin = (ROOT / 'blue-tick-admin.html').read_text(encoding='utf-8')
search_page = (ROOT / 'search.html').read_text(encoding='utf-8')
assert 'writeBatch(db)' in blue_tick_admin, 'Blue Tick approval and profile verification must be committed atomically'
assert "status==='approved'&&x.module==='rishta'" in blue_tick_admin, 'Only approved Rishta applications may activate this profile badge'
assert "batch.update(profileRef,{creatorVerified:true,creatorVerifiedAt:serverTimestamp()})" in blue_tick_admin, 'Admin approval must set the verified profile flag'
assert "if(p.creatorVerified===true)" in search_page, 'Approved verified profiles must render the badge'
assert 'rogo-verified-badge' in search_page and 'RoGo Verified Creator' in search_page, 'Verified badge must have visible and accessible identity'
print('RoGo Blue Tick approval audit passed: admin approval activates the Rishta profile badge atomically.')

# Blue Tick admin workflow and duplicate-pending guard.
blue_tick_apply = (ROOT / 'blue-tick-apply.html').read_text(encoding='utf-8')
assert "where('uid','==',current.uid)" in blue_tick_apply, 'Blue Tick duplicate check must be scoped to the signed-in user'
assert "d.data().status==='pending'&&d.data().module===application.module" in blue_tick_apply, 'Duplicate pending requests must be blocked per service without requiring a new composite index'
assert 'Earning، Video اور Call & Chat کے بیجز ابھی مکمل نہیں' in blue_tick_admin, 'Admin must not imply unsupported module badges are live'

app_js = (ROOT / 'app.js').read_text(encoding='utf-8')
assert "p.creatorVerified === true" in app_js and "$('myProfileName').append(' ', badge)" in app_js, 'The profile owner must see their approved Blue Tick'

assert 'مجوزہ پیکج ریٹس ہیں؛ ادائیگی کا نظام ابھی فعال نہیں' in blue_tick_apply, 'Blue Tick pricing must be clearly labeled as proposed and unpaid'
assert 'آپ کے Rishta پروفائل پر Blue Tick فعال ہے' in blue_tick_apply, 'Approved Rishta applications must show the active badge status to the owner'
assert 'اس ایپ کا Blue Tick ابھی دستیاب نہیں' in blue_tick_apply, 'Other app approvals must not imply an unavailable badge is active'


# Shared Invite & Earn entry points across all four RoGo apps.
invite_module = (ROOT / 'invite-bonus.js').read_text(encoding='utf-8')
for page_name in ['index.html', 'earning.html', 'video.html', 'callchat.html', 'rishta.html']:
    page = (ROOT / page_name).read_text(encoding='utf-8')
    assert 'src="invite-bonus.js"' in page, f'{page_name} must show the shared Invite & Earn panel'
assert "collection(db, 'referrals')" in invite_module and "where('inviterUid', '==', user.uid)" in invite_module, 'Invite panel must count only the signed-in inviter team'
assert "index.html" in invite_module and "rishta.html" in invite_module, 'Invite links must route new members to an app registration entry'
assert "appends" not in invite_module.lower()
assert 'اہل اور تصدیق شدہ حقیقی آمدنی' in invite_module, 'Bonus must depend on verified legitimate activity'
assert 'صرف نئے ممبر کی فیس یا ڈپازٹ پر بونس نہیں ملے گا' in invite_module, 'Referral rewards must not be funded by joining fees or deposits'
assert "new URLSearchParams(location.search).get('ref')" in app_js, 'Main registration must attribute invite links'
rishta_invite_source = (ROOT / 'rishta.html').read_text(encoding='utf-8')
assert 'id="rishtaInviteLink"' in rishta_invite_source and "const pastedInviteLink=$('rishtaInviteLink').value.trim()" in rishta_invite_source and "doc(db,'referrals',credential.user.uid)" in rishta_invite_source, 'Standalone Rishta registration must use the optional pasted inviter link'
assert '.rogo-invite-bonus' in account_css and '.rogo-invite-row' in account_css, 'Invite links must use compact responsive styling'
print('RoGo cross-app Invite & Earn audit passed.')


# Required registration controls must visibly carry an asterisk; optional controls must not.
import re
rishta_labels = dict(re.findall(r'<label for="([^"]+)">([^<]*)</label>', rishta))
for required_field in ['email', 'password', 'age', 'country', 'province', 'district', 'city', 'education', 'rishtaReportCategory']:
    label = rishta_labels.get(required_field, '')
    assert label.rstrip().endswith('*'), f'Required field {required_field} must show an asterisk'
for optional_field in ['phoneNumber', 'rishtaInviteLink', 'name', 'gender', 'adda', 'chak', 'educationDetail', 'caste', 'profession', 'qualificationFile', 'about', 'rishtaReportMessage', 'rishtaReportScreenshots', 'rishtaReportVideo']:
    label = rishta_labels.get(optional_field, '')
    assert label and not label.rstrip().endswith('*'), f'Optional field {optional_field} must not show an asterisk'
print('RoGo Rishta required/optional field marker audit passed.')


# Registration report regression checks: whitespace must normalize before counting words,
# and client validation must enforce all attachment limits before any upload.
assert r"replace(/\s+/g,' ')" in rishta, 'Report text must normalize all whitespace before counting words'
assert "const words=messageText?messageText.split(' ').length:0;" in rishta, 'Report word count must use normalized text'
assert "if(words>150)" in rishta, 'Registration report must reject more than 150 words'
assert "screens.length>3" in rishta and "file.size>5*1024*1024" in rishta, 'Report must cap screenshots at three and 5 MB each'
assert "video.size>20*1024*1024" in rishta and "duration>30" in rishta, 'Report video must be capped at 20 MB and 30 seconds'
assert "await uploadBytes(object,file,{contentType:file.type})" in rishta, 'Validated screenshots must upload with declared content type'
assert "await uploadBytes(object,video,{contentType:video.type})" in rishta, 'Validated report video must upload with declared content type'
storage_rules = (ROOT.parent / 'storage.rules').read_text(encoding='utf-8')
assert "match /reportAttachments/{uid}/{reportId}/{fileName}" in storage_rules, 'Report screenshots need a dedicated private Storage path'
assert "match /rishtaReportVideos/{uid}/{reportId}/{fileName}" in storage_rules, 'Report videos need a dedicated private Storage path'
assert "allow read: if isAdmin() || (signedIn() && request.auth.uid == uid);" in storage_rules, 'Report evidence must remain owner/admin-only'
assert 'id="loadMoreProfiles"' in rishta and 'async function loadApprovedProfiles(reset=false)' in rishta, 'Rishta approved profiles need a real paginated Load More flow'
assert 'startAfter(approvedProfileCursor)' in rishta and 'limit(approvedProfilesPageSize)' in rishta, 'Approved profile pages must use a Firestore cursor and bounded page size'
assert 'approvedProfilesReloadRequested=true' in rishta and 'void loadApprovedProfiles(true)' in rishta, 'Changing filters during a page load must queue a clean first-page reload'
assert "['filterCountry','filterProvince','filterGender'].forEach" in rishta and "loadApprovedProfiles(true)" in rishta, 'Changing global profile filters must restart pagination from the first page'
assert 'newlyUploadedQualificationPath=path' in rishta and 'deleteObject(storageRef(storage,newlyUploadedQualificationPath))' in rishta, 'Failed profile saves must clean up newly uploaded qualification files'
assert 'where(\'uid\',\'==\',currentUser.uid)' in rishta and 'const alreadyPending=ownSuggestions.docs.some' in rishta, 'A user must not submit duplicate pending caste, adda, or village suggestions'
assert 'phoneDigits.startsWith(dialDigits)' in rishta and 'phoneDigits.startsWith(dialDigits)' in account_js, 'Both signup forms must accept national numbers and numbers already prefixed with the selected country calling code'
assert account_js.count("const phoneDigits = (") == 1, 'All-in-One signup must use the validated phone input snapshot rather than rereading it after account creation'
assert 'selectedFile.size<=0' in rishta, 'Empty qualification documents must be rejected before upload'
assert "$('qualificationFile').value='';" in rishta, 'Successful qualification uploads must clear the file input to prevent accidental duplicate uploads'
print('RoGo Rishta registration report validation and private evidence audit passed.')
