from html.parser import HTMLParser
from pathlib import Path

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
assert "اصل اپلوڈ/مونیٹائزیشن فیچر الگ تکمیل چاہتا ہے" in source
assert "کال فیچر ابھی فعال نہیں" in source
assert "مرکزی ڈیش بورڈ پر واپس جائیں" in source
assert not audit.buttons, "Preview must not show inert buttons as working controls"
print("RoGo design preview audit passed: all four app links/pages, honest feature labels, and no fake active controls.")
