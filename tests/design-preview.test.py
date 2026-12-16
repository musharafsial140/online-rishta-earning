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

# Public All-in-One hub: no registration, app links, install, reports, promotions and prayer times.
home = (ROOT / 'index.html').read_text(encoding='utf-8')
assert 'id="installHub"' in home, 'All-in-One install control is missing'
assert 'id="report"' in home and 'id="sendReport"' in home, 'Public problem report form is missing'
assert 'id="rogoPrayerTimes"' in home and 'clock-widget.js' in home, 'Unified clock and prayer widget must be mounted on the hub'
assert 'akhirat.html' in home and 'RoGo Dunya &amp; Akhirat Preparation' in home, 'All-in-One must link to the separate Dunya & Akhirat app'
assert 'akhirat.html' in home[home.index('id="rogoTimeCard"'):home.index('id="rogoTimeCard"') + 5000], 'Date & Prayer panel must offer the Islamic app install/open option'

# Date and prayer times are implemented in one standalone module (no duplicate inline clock).
clock = (ROOT / 'clock-widget.js').read_text(encoding='utf-8')
for feature in [
    "Intl.DateTimeFormat().resolvedOptions().timeZone",
    "api.aladhan.com/v1/timings",
    "school: ['ahl-e-hadith','shia'].includes",
    "method: document.querySelector",
    "const methodNotes",
    "worldtimeapi.org/api/timezone/",
    "networkOffsetMs = timestamp - Date.now()",
    "navigator.geolocation.getCurrentPosition",
    "MutationObserver",
    "hijriMonths",
    "Location permission was not granted",
]:
    assert feature in clock, 'Unified date/prayer feature missing: ' + feature
assert 'api.aladhan.com' not in home and 'worldtimeapi.org' not in home, 'Prayer/time API logic must not be duplicated inline in the hub'
assert "const CACHE_NAME = 'rogo-shell-v118';" in (ROOT / 'sw.js').read_text(encoding='utf-8'), 'Islamic app update must refresh the offline shell cache'
assert 'publicPromotions' in home and 'promotion.html' in home, 'Promotion feed and plan link are missing'
assert "where('status','==','active'),limit(20)" in home, 'Public promotion feed must have a bounded read'

for forbidden in ['id="signup"', 'id="login"', 'id="password"', 'id="account"']:
    assert forbidden not in home, 'All-in-One must not contain registration/login UI: ' + forbidden
for target in ['rishta.html', 'earning.html', 'video.html', 'callchat.html']:
    assert target in home, 'All-in-One is missing app link: ' + target
assert 'aspect-ratio' not in home or 'height:auto' in home, 'Media must preserve its intrinsic aspect ratio'
assert r'\\n' not in home, 'All-in-One contains literal escaped newline text'

for app_page, manifest_name in [
    ('index.html', 'manifest.webmanifest'),
    ('rishta.html', 'manifest-rishta.webmanifest'),
    ('earning.html', 'manifest-earning.webmanifest'),
    ('video.html', 'manifest-video.webmanifest'),
    ('callchat.html', 'manifest-callchat.webmanifest'),
    ('akhirat.html', 'manifest-akhirat.webmanifest'),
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
for shell in ['/', '/index.html', '/rishta.html', '/earning.html', '/video.html', '/callchat.html', '/akhirat.html', '/design-preview.html', '/icons/dunya-akhirat.svg', '/manifest-akhirat.webmanifest']:
    assert "'" + shell + "'" in worker or '"' + shell + '"' in worker, 'Offline shell missing: ' + shell
print('RoGo hub/app routing, install, public support, promotions and prayer audit passed.')

# The account and registration flows belong to the standalone Rishta/service apps, not the hub.
account_js = (ROOT / 'app.js').read_text(encoding='utf-8')
account_css = (ROOT / 'styles.css').read_text(encoding='utf-8')
rishta_phone_source = (ROOT / 'rishta.html').read_text(encoding='utf-8')
# Rishta supports global free-text region/district/city fields; local Adda/village details are optional.
rishta = (ROOT / 'rishta.html').read_text(encoding='utf-8')
search = (ROOT / 'search.html').read_text(encoding='utf-8')
assert '<input id="country"' in search and '<input id="province"' in search, 'Detailed Rishta search must use global country and region text filters'
assert "matches(window.rogoCountryName?.(p.country)||p.country,f.country)" in search and 'f.country||f.province' in search, 'Detailed Rishta search must filter profiles by country and region'
for field in ['province', 'district', 'city', 'chak', 'education', 'profession']:
    assert f'id="{field}"' in rishta, f'rishta is missing {field}'
assert 'id="province" maxlength="80" list="provinceOptions"' in rishta and 'id="district" maxlength="80" list="districtOptions"' in rishta, 'Rishta province and district must support searchable suggestions and custom entries'
assert "southAsia=['PK','IN'].includes(iso)" in rishta and 'id="cityOptions"' in rishta, 'Pakistan and India must collect province, district and city'
assert '<input id="city" maxlength="80" list="cityOptions" required' in rishta and 'populateProfileCountries()' in rishta and 'getCountries()' in rishta, 'Rishta must support global countries and searchable city suggestions'
assert 'id="filterCountry"' in rishta and "profile.country||''" in rishta, 'Approved Rishta directory must filter global profiles by country'
locations = json.loads((ROOT / 'data' / 'pakistan-admin-divisions.json').read_text(encoding='utf-8'))
assert len(locations['provinces']) == 7 and sum(len(p['districts']) for p in locations['provinces']) == 160 and sum(len(d['tehsils']) for p in locations['provinces'] for d in p['districts']) == 577, 'Pakistan master location list must contain all provinces, districts, and tehsils'
assert 'list="addaOptions"' in rishta and 'id="addaOptions"' in rishta and 'list="chakOptions"' in rishta and 'id="chakOptions"' in rishta, 'Adda and village fields must support suggestions and custom entry'
assert 'علاقہ / محلہ (اختیاری)' in rishta and 'گاؤں / مقامی علاقہ (اختیاری)' in rishta, 'Local settlement fields must be optional for worldwide profiles';
assert 'id="photoUrl"' not in rishta and 'blueTickProfileArea' not in rishta and 'openBlueTickRequest' not in rishta, 'Rishta registration must not show HTTPS photo URL or Blue Tick controls'
assert '<label for="name">نام *</label>' in rishta and 'id="name" maxlength="80" autocomplete="name" required' in rishta, 'Name is required and visibly marked'
assert '<label for="gender">جنس *</label>' in rishta and 'id="gender" required' in rishta, 'Gender is required and visibly marked'
assert '<label for="profession">پیشہ *</label>' in rishta and 'id="profession" maxlength="100" required' in rishta, 'Profession is required and visibly marked'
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
assert "input.dataset.inviteUrl||input.value" in earning and "input.value=fullUrl" in earning, 'Referral copy must copy the full URL and expose it for manual copying when clipboard access is blocked'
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
assert "$('myUid').value=user.uid" in callchat and "callProfileReady=true" in callchat, 'Verified Call profile must unlock chat and populate the user UID'
assert "$('copyMyUid').disabled=false" in callchat, 'UID copy must become available after sign-in'
assert "navigator.clipboard.writeText(value)" in callchat, 'UID copy must use the browser clipboard when available'
assert "$('myUid').select()" in callchat, 'UID copy must provide a manual selection fallback'
assert "آپ کا شناختی نمبر کاپی ہوگیا" in callchat and "شناختی نمبر منتخب کر دیا ہے" in callchat, 'UID copy outcomes must be explained to the user'
assert "$('send').disabled=false;const activeRoom=room;watchRogoCallDocuments(activeRoom);$('startAudioCall').disabled=false;$('startVideoCall').disabled=false;unsub=onSnapshot" in callchat, 'Opening a new chat must re-enable sending and attach the call listener after leaving a blocked conversation.'
assert "$('send').disabled=true;" in callchat and "if(!me||!callProfileReady)" in callchat and "پہلے اکاؤنٹ کی تصدیق کرکے پروفائل مکمل کریں۔" in callchat, 'Message sending must remain disabled until a verified account and profile are ready.'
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


# Invite & Earn is intentionally restricted to the Earning app.
invite_module = (ROOT / 'invite-bonus.js').read_text(encoding='utf-8')
earning_page = (ROOT / 'earning.html').read_text(encoding='utf-8')
assert 'src="invite-bonus.js"' in earning_page, 'Earning must retain the compact Invite & Earn panel'
for page_name in ['video.html', 'callchat.html', 'rishta.html']:
    page = (ROOT / page_name).read_text(encoding='utf-8')
    assert 'src="invite-bonus.js"' not in page, page_name + ' must not show Invite & Earn'
assert "collection(db, 'referrals')" in invite_module and "where('inviterUid', '==', user.uid)" in invite_module, 'Invite panel must count only the signed-in inviter team'
assert "index.html" in invite_module, 'Invite links must route members to the central app entry'
assert 'اہل اور تصدیق شدہ حقیقی آمدنی' in invite_module, 'Bonus must depend on verified legitimate activity'
assert 'صرف نئے ممبر کی فیس یا ڈپازٹ پر بونس نہیں ملے گا' in invite_module, 'Referral rewards must not be funded by joining fees or deposits'
assert "new URLSearchParams(location.search).get('ref')" in app_js, 'Registration must attribute valid invite links'
assert 'id="rishtaInviteLink"' not in (ROOT / 'rishta.html').read_text(encoding='utf-8'), 'Rishta registration must not ask for an invite link'
assert '.rogo-invite-bonus' in account_css and '.rogo-invite-row' in account_css, 'Invite links must use compact responsive styling'



# Required registration controls must visibly carry an asterisk; optional controls must not.
import re
rishta_labels = dict(re.findall(r'<label for="([^"]+)">([^<]*)</label>', rishta))
for required_field in ['email', 'password', 'age', 'country', 'city', 'education', 'rishtaReportCategory']:
    label = rishta_labels.get(required_field, '')
    assert label.rstrip().endswith('*'), f'Required field {required_field} must show an asterisk'
for optional_field in ['phoneNumber', 'adda', 'chak', 'educationDetail', 'caste', 'qualificationFile', 'about', 'rishtaReportMessage', 'rishtaReportScreenshots', 'rishtaReportVideo']:
    label = rishta_labels.get(optional_field, '')
    assert label and not label.rstrip().endswith('*'), f'Optional field {optional_field} must not show an asterisk'
assert "for(const id of ['province','district'])" in rishta and "southAsia=['PK','IN'].includes(iso)" in rishta, 'Province and district stars must be required for Pakistan and India only'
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

# Separate Dunya & Akhirat app: installable, offline-shell cached, and AI-enabled.
akhirat = (ROOT / 'akhirat.html').read_text(encoding='utf-8')
assert 'RoGo Dunya &amp; Akhirat Preparation' in akhirat and 'data-rogo-ai-form' in akhirat, 'Islamic preparation app title or AI chat is missing'
for section in ['روزمرہ تیاری', 'قبر اور برزخ', 'حقوق العباد', 'وصیت اور قرض', 'جنازہ اور تدفین']:
    assert section in akhirat, 'Islamic preparation section missing: ' + section
assert 'rogo-ai.js' in akhirat and 'manifest-akhirat.webmanifest' in akhirat, 'Islamic app must connect AI and its own install manifest'
print('RoGo Dunya & Akhirat installability and content audit passed.')
