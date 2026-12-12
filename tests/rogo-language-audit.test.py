from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
language = (ROOT / "public/language.js").read_text(encoding="utf-8")
pages = {
    "hub": (ROOT / "public/index.html").read_text(encoding="utf-8"),
    "video": (ROOT / "public/video.html").read_text(encoding="utf-8"),
    "earning": (ROOT / "public/earning.html").read_text(encoding="utf-8"),
    "rishta": (ROOT / "public/rishta.html").read_text(encoding="utf-8"),
    "callchat": (ROOT / "public/callchat.html").read_text(encoding="utf-8"),
}

assert "const langs = ['ur','en'];" in language, "Only Urdu and English should be offered"
assert "window.rogoSetLanguage=applyLanguage" in language, "Shared language setter is not exposed"
assert "localStorage.setItem('rogoLanguage',lang)" in language, "Language choice must persist across app pages"
assert "document.documentElement.dir=lang==='ur'?'rtl':'ltr'" in language, "Urdu/English direction switching is missing"
assert "title?.dataset[lang]" in language, "Localized page title handling is missing"

expected = {
    "hub": ("RoGo App",),
    "video": ("RoGo Video App",),
    "earning": ("RoGo Earning App",),
    "rishta": ("RoGo Rishta App",),
    "callchat": ("RoGo Call & Chat",),
}
for page_name, page in pages.items():
    assert 'src="language.js"' in page, f"{page_name} does not load the shared language engine"
    for brand in expected[page_name]:
        assert brand in page, f"{page_name} is missing its official English brand name"

for english_phrase in (
    "Identity Verification (KYC)",
    "Coming Soon. KYC is currently disabled.",
    "WORLDWIDE · TASK BASED",
    "Invite & Earn — اپنی ٹیم بنائیں",
    "Deposit / رقم جمع کروائیں",
    "Checking connection status…",
    "Offline Mesh",
):
    assert english_phrase in language, f"Missing Urdu/English translation pair: {english_phrase}"

assert "languageToggle').addEventListener" not in pages["hub"], "Legacy language toggle conflicts with shared language engine"

# Verify complete translations for the key visible flows on every app.
for phrase in (
    "ویڈیو کا عنوان",
    "مختصر دعوتی کوڈ",
    "RoGo Call & Chat میں خوش آمدید",
    "پہلے اپنے موبائل نمبر کی تصدیق کریں، پھر اپنا نام اور پروفائل مکمل کریں۔",
    "Identity Verification (KYC)",
    "SAFE MATCHING · ADULTS 18+",
    "ROGO VIDEO · WATCH & SHARE",
    "RoGo Video کو الگ انسٹال کریں",
    "RoGo Earning کو الگ انسٹال کریں",
    "RoGo Call & Chat کو الگ انسٹال کریں",
    "RoGo Rishta کو موبائل پر الگ ایپ کے طور پر انسٹال کیا جا سکتا ہے۔",
    "صوبہ منتخب کریں",
    "ریاست منتخب کریں",
):
    assert phrase in language, f"Missing translation source: {phrase}"



for channel_phrase in (
    "RoGo Channels — اپنے چینلز",
    "اپنا عوامی چینل بنائیں، پوسٹس شیئر کریں اور دوسرے چینلز کو فالو کریں۔",
    "نیا چینل بنائیں",
    "چینل کا نام",
    "چینل شناخت (مثلاً rogo_updates)",
    "تعارف (اختیاری)",
    "چینل بنائیں",
    "چینلز دریافت کریں",
    "چینلز لوڈ ہو رہے ہیں…",
    "پوسٹ شائع کریں",
    "چینل دیکھیں",
    "فالو کریں",
    "فالو ہوگیا",
    "ابھی کوئی چینل موجود نہیں۔ پہلا چینل آپ بنائیں۔",
    "پہلے فون نمبر کی تصدیق اور پروفائل مکمل کریں۔",
    "چینل کا نام 2 سے 60 اور شناخت 3 سے 30 حروف کی ہونی چاہیے۔",
    "چینل کامیابی سے بن گیا۔",
    "چینل نہیں بن سکا؛ شناخت پہلے سے استعمال ہو سکتی ہے یا اجازت درکار ہے۔",
    "پوسٹ 1 سے 5000 حروف کے درمیان لکھیں۔",
    "پوسٹ شائع نہیں ہو سکی۔",
    "چینلز لوڈ نہیں ہو سکے۔",
    "پوسٹس لوڈ نہیں ہو سکیں۔",
):
    assert channel_phrase in language, f"Missing channel language pair: {channel_phrase}"

for english_phrase in (
    "Chats",
    "Use a simple WhatsApp-like way to connect with a friend.",
    "For now, you need an approved user's RoGo ID to start a chat. The latest 100 messages are shown in each conversation.",
    "My RoGo ID",
    "Your RoGo ID will appear here after login",
    "Copy my ID",
    "Friend's RoGo ID",
    "User ID",
    "Start Chat",
    "Chat messages",
    "Write your message",
    "Block User",
    "Unblock User",
    "Report User",
    "Enter your name",
    "A short introduction about yourself",
    "About you (optional)",
    "Enter country name or calling code",
    "Select country",
    "Country calling code",
    "6-digit code",
    "Log In",
    "Sign In",
    "Create Account",
    "Get Started",
    "Create Profile",
    "No profiles found",
):
    assert english_phrase in language, f"Missing Urdu translation for English interface text: {english_phrase}"

for official_name in ("RoGo App", "RoGo Video App", "RoGo Earning App", "RoGo Rishta App", "RoGo Call & Chat"):
    assert official_name in language, f"Official app name is missing: {official_name}"

assert "candidate.endsWith(' ')" in language, "Dynamic message prefixes must be localized without changing user-entered suffixes"
assert "updateCountryRegions(true)" in language, "Country region placeholders must refresh when language changes"


assert "callGuideEnglish" not in pages["callchat"] and "callGuideUrdu" not in pages["callchat"], "Call & Chat must use the same global language selector"
assert "document.addEventListener(\"rogo:languagechange\"" in pages["callchat"], "Call & Chat dynamic connection text must follow global language changes"
assert "document.dispatchEvent(new Event('rogo:languagechange'))" in language, "Shared language engine must notify dynamic app components"
assert "Joining the Mesh network is optional." in pages["callchat"], "Call & Chat guide needs an English version"
assert "میش نیٹ ورک میں حصہ لینا اختیاری ہوگا" in pages["callchat"], "Call & Chat guide needs an Urdu version"


for phrase in (
    "Chrome مینو سے Install app یا Add to Home Screen منتخب کریں۔",
    "آف لائن میش نیٹ ورک موڈ ابھی تجرباتی/زیرِ تیاری ہے۔",
    "موبائل نمبر کی کامیابی سے تصدیق ہوگئی۔ پروفائل مکمل کریں۔",
    "آپ کا شناختی نمبر کاپی ہوگیا؛ دوست کو بھیج دیں۔",
    "رشتہ پروفائل بنائیں اور منظور شدہ رشتے تلاش کریں۔",
    "آپ بغیر لاگ اِن بھی رشتے دیکھ سکتے ہیں۔ پروفائل بنانے کے لیے اوپر بٹن دبائیں۔",
    "پروفائلز لوڈ نہیں ہو سکیں؛ دوبارہ کوشش کریں۔",
    "ستارہ (*) والے تمام لازمی خانے پُر کریں۔",
):
    assert phrase in language, f"Missing full Urdu/English wording: {phrase}"


assert "const reverse=Object.keys(translations).find(candidate=>translations[candidate]?.en===key);" in language, "Urdu mode must reverse-translate English-authored interface text"
assert "const englishPrefix=Object.keys(translations)" in language, "Urdu mode must translate dynamic English prefixes"
assert "lang==='ur'?translations[key]?.ur:null" in language, "Urdu mode must support explicit Urdu dictionary values"

# Regression checks for fully localized standalone app screens and shared controls.
for phrase in (
    "Phone number in international format",
    "Verify and log in",
    "This service can also be installed as a standalone app without All-in-One, where the browser supports it.",
    "This selects the RoGo connection mode; it does not switch the phone’s mobile data or Wi-Fi on or off.",
    "Joining the Mesh network is optional. Regular internet messaging remains available if you decline.",
    "Contact friends with a simple WhatsApp-like interface. A RoGo user ID for an approved user is currently required to start a chat. Each chat shows the latest 100 messages.",
    "Create a public channel, share posts, and follow other channels.",
    "Videos about using the app, reporting issues and getting help will appear here.",
    "روگو کال اور چیٹ بنیادی استعمال کے لیے مفت ہوگا۔",
    "مختصر ویڈیوز",
    "دنیا بھر میں · کام کی بنیاد پر",
):
    assert phrase in language, f"Missing complete Urdu/English translation pair: {phrase}"

print("RoGo language audit passed: Urdu/English selector, persistence, RTL/LTR, bilingual app pages, and official brand names.")
