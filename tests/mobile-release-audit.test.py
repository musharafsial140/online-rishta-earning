from pathlib import Path
from html.parser import HTMLParser

PAGES = {
    "All-in-One": Path("public/index.html"),
    "Rishta": Path("public/rishta.html"),
    "Earning": Path("public/earning.html"),
    "Video": Path("public/video.html"),
    "Call & Chat": Path("public/callchat.html"),
}

class PageAudit(HTMLParser):
    def __init__(self):
        super().__init__()
        self.meta_viewport = False
        self.language = None
        self.direction = None
        self.has_status = False
        self.has_home_link = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "meta" and attrs.get("name", "").lower() == "viewport":
            self.meta_viewport = "width=device-width" in attrs.get("content", "")
        if tag == "html":
            self.language = attrs.get("lang")
            self.direction = attrs.get("dir")
        if attrs.get("role") == "status" or attrs.get("aria-live") in ("polite", "assertive"):
            self.has_status = True
        if tag == "a" and attrs.get("href") in ("index.html", "/"):
            self.has_home_link = True

failures = []
for name, path in PAGES.items():
    source = path.read_text(encoding="utf-8")
    audit = PageAudit()
    audit.feed(source)
    checks = {
        "responsive viewport": audit.meta_viewport,
        "declared language": bool(audit.language),
        "Urdu/English text direction": audit.direction in ("rtl", "ltr"),
        "accessible status region": audit.has_status,
        "route back to All-in-One": audit.has_home_link,
    }
    for label, passed in checks.items():
        print(("PASS" if passed else "FAIL") + f": {name} — {label}")
        if not passed:
            failures.append(f"{name}: {label}")

styles = Path("public/styles.css").read_text(encoding="utf-8")
if "@media" not in styles:
    failures.append("shared stylesheet has no responsive media query")
    print("FAIL: shared stylesheet has no responsive media query")
else:
    print("PASS: shared stylesheet includes responsive media queries")

if failures:
    raise SystemExit("RoGo mobile release audit failed: " + "; ".join(failures))
