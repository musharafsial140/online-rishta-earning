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
print("RoGo language audit passed: Urdu/English selector, persistence, RTL/LTR, bilingual app pages, and official brand names.")
