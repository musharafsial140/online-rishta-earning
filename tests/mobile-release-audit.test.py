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

# A single missing optional shell asset must not abort service-worker installation.
service_worker = Path("public/sw.js").read_text(encoding="utf-8")
for label, passed in {
    "service-worker shell uses independent cache attempts": "Promise.allSettled(APP_SHELL.map(path => cache.add(path)))" in service_worker,
    "service-worker shell does not use all-or-nothing cache.addAll": "cache.addAll(APP_SHELL)" not in service_worker,
    "service-worker cache version is explicit and versioned": bool(__import__("re").search(r"const CACHE_NAME = 'rogo-shell-v[0-9]+';", service_worker)),
}.items():
    print(("PASS" if passed else "FAIL") + f": offline reliability — {label}")
    if not passed:
        failures.append(f"offline reliability: {label}")

styles = Path("public/styles.css").read_text(encoding="utf-8")
if "@media" not in styles:
    failures.append("shared stylesheet has no responsive media query")
    print("FAIL: shared stylesheet has no responsive media query")
else:
    print("PASS: shared stylesheet includes responsive media queries")


# Standalone PWA manifests must match each app's identity and entry point.
import json
manifest_checks = {
    "Call & Chat": ("public/manifest-callchat.webmanifest", "RoGo Call & Chat", "/callchat.html", "#0759c7", "/icons/callchat.svg"),
    "Video": ("public/manifest-video.webmanifest", "RoGo Video", "/video.html", "#1769aa", "/icons/video.svg"),
    "Earning": ("public/manifest-earning.webmanifest", "RoGo Earning", "/earning-welcome.html", "#c58a12", "/icons/earning.svg"),
    "Rishta": ("public/manifest-rishta.webmanifest", "RoGo Rishta", "/rishta.html", "#e91e63", "/icons/rishta.svg"),
}
for app, (manifest_path, expected_name, expected_start, expected_theme, expected_icon) in manifest_checks.items():
    data = json.loads(Path(manifest_path).read_text(encoding="utf-8"))
    page_name = app.lower().replace(" & ", "").replace(" ", "")
    checks = {
        "standalone app name": data.get("name") == expected_name,
        "correct app entry point": data.get("start_url") == expected_start,
        "standalone display mode": data.get("display") == "standalone",
        "app-specific icon": any(icon.get("src") == expected_icon for icon in data.get("icons", [])),
        "page links its own manifest": (f'href="/manifest-{page_name}.webmanifest"' in PAGES[app].read_text(encoding="utf-8") or f'href="manifest-{page_name}.webmanifest"' in PAGES[app].read_text(encoding="utf-8")),
    }
    if expected_theme:
        checks["brand-matched theme color"] = data.get("theme_color") == expected_theme
    for label, passed in checks.items():
        print(("PASS" if passed else "FAIL") + f": {app} PWA — {label}")
        if not passed:
            failures.append(f"{app} PWA: {label}")

# Earning's manifest launches the welcome page, so that exact entry route must link the manifest and expose install guidance.
earning_welcome = Path("public/earning-welcome.html").read_text(encoding="utf-8")
for label, passed in {
    "manifest is linked from the actual Earning start page": 'href="/manifest-earning.webmanifest"' in earning_welcome,
    "standalone install action exists on the Earning start page": 'id="installEarningWelcome"' in earning_welcome and "beforeinstallprompt" in earning_welcome,
    "install controller is included in CI inline-module syntax checks": '<script type="module">(()=>{let installPrompt=null;' in earning_welcome,
    "install feedback is announced accessibly": 'id="earningWelcomeInstallStatus" role="status"' in earning_welcome,
}.items():
    print(("PASS" if passed else "FAIL") + f": Earning welcome PWA — {label}")
    if not passed:
        failures.append(f"Earning welcome PWA: {label}")


# Standalone Call & Chat install affordance and rendered-source hygiene.
callchat = Path("public/callchat.html").read_text(encoding="utf-8")
mobile_qa = Path("docs/ROGO-MOBILE-RELEASE-QA.md").read_text(encoding="utf-8")
for label, passed in {
    "standalone install card exists": 'id="callchatInstallCard"' in callchat,
    "install button is wired to browser prompt": 'id="installStandaloneApp"' in callchat and "beforeinstallprompt" in callchat and "promptEvent.prompt()" in callchat,
    "only one install prompt controller is registered": callchat.count("beforeinstallprompt") == 1,
    "embedded and already-installed modes hide install card": "if(embedded||installed){card.hidden=true;return}" in callchat,
    "footer has no visible escaped newline prefix": r"\n<footer" not in callchat,
    "mobile QA list uses real line breaks": r"\n- On Call & Chat" not in mobile_qa,
}.items():
    print(("PASS" if passed else "FAIL") + f": Call & Chat install — {label}")
    if not passed:
        failures.append(f"Call & Chat install: {label}")


# Every standalone app hides its own install affordance when embedded in the hub.
rishta = Path("public/rishta.html").read_text(encoding="utf-8")
earning = Path("public/earning.html").read_text(encoding="utf-8")
video = Path("public/video.html").read_text(encoding="utf-8")
for label, passed in {
    "Rishta install button is hidden in embedded view": "get('embedded')==='1')$('installRishta').hidden=true" in rishta,
    "Earning install card is hidden in embedded view": "embedded && btn) { btn.hidden = true; btn.closest('.card')?.setAttribute('hidden', '')" in earning,
    "Video install card is hidden in embedded view": "embedded && btn) { btn.hidden = true; btn.closest('.card')?.setAttribute('hidden', '')" in video,
}.items():
    print(("PASS" if passed else "FAIL") + f": embedded install UI — {label}")
    if not passed:
        failures.append(f"embedded install UI: {label}")

# Hub manifest and every declared standalone icon must resolve to a real hosted file.
# All-in-One install controller must handle browser prompt, manual fallback, and already-installed state.
hub_source = Path("public/index.html").read_text(encoding="utf-8")
for label, passed in {
    "install controller detects standalone installed mode": "matchMedia('(display-mode: standalone)').matches" in hub_source and "navigator.standalone===true" in hub_source,
    "install controller handles accepted and dismissed prompt outcomes": "choice?.outcome==='accepted'" in hub_source and "Installation was cancelled" in hub_source,
    "install controller gives Chrome manual-install instructions": "choose Install app" in hub_source and "Add to Home Screen" in hub_source,
    "install controller gives iOS Share-sheet instructions": "tap Share, then choose Add to Home Screen" in hub_source,
    "install button is disabled after successful installation": "install.textContent='RoGo Installed'" in hub_source and "install.disabled=true" in hub_source,
}.items():
    print(("PASS" if passed else "FAIL") + f": All-in-One install UX — {label}")
    if not passed:
        failures.append(f"All-in-One install UX: {label}")


hub_manifest = json.loads(Path("public/manifest.webmanifest").read_text(encoding="utf-8"))
hub_checks = {
    "hub identity": hub_manifest.get("name") == "RoGo App" and hub_manifest.get("start_url") == "/",
    "all four app shortcuts": {item.get("url") for item in hub_manifest.get("shortcuts", [])} >= {"/rishta.html", "/earning.html", "/video.html", "/callchat.html"},
    "hub icon declared": any(icon.get("src") == "/icons/rogo.svg" for icon in hub_manifest.get("icons", [])),
}
for label, passed in hub_checks.items():
    print(("PASS" if passed else "FAIL") + f": All-in-One PWA — {label}")
    if not passed:
        failures.append(f"All-in-One PWA: {label}")

# Chromium installability requires a declared 192px or 512px app icon.
for manifest_path in ["public/manifest.webmanifest", *[item[0] for item in manifest_checks.values()]]:
    data = json.loads(Path(manifest_path).read_text(encoding="utf-8"))
    has_install_size = any(
        icon.get("sizes") == "any" or {"192x192", "512x512"} <= set(icon.get("sizes", "").split())
        for icon in data.get("icons", [])
    )
    print(("PASS" if has_install_size else "FAIL") + f": {manifest_path} — install-size app icon declared")
    if not has_install_size:
        failures.append(f"{manifest_path}: no install-size app icon")


for manifest_path in ["public/manifest.webmanifest", *[item[0] for item in manifest_checks.values()]]:
    data = json.loads(Path(manifest_path).read_text(encoding="utf-8"))
    for icon in data.get("icons", []):
        icon_src = icon.get("src", "")
        local_path = Path("public") / icon_src.lstrip("/")
        valid = bool(icon_src) and local_path.is_file() and local_path.stat().st_size > 0
        print(("PASS" if valid else "FAIL") + f": {manifest_path} — icon asset exists ({icon_src})")
        if not valid:
            failures.append(f"{manifest_path}: missing icon asset {icon_src}")
        if icon.get("purpose") and "maskable" in icon.get("purpose", "") and "any" not in icon.get("purpose", ""):
            print(f"INFO: {manifest_path} — maskable icon is separately declared")

if failures:
    raise SystemExit("RoGo mobile release audit failed: " + "; ".join(failures))


# Call & Chat must start with its own Get Started -> phone OTP -> profile flow, not the shared Gmail gate.
callchat_auth_gate = Path("public/auth-gate.js").read_text(encoding="utf-8")
for label, passed in {
    "shared email/Gmail gate is skipped on Call & Chat": "if (document.body.classList.contains('rogo-callchat-page'))" in callchat_auth_gate,
    "Call & Chat begins with Get Started": 'id="callGetStartedButton"' in callchat and 'id="callGetStarted"' in callchat,
    "phone signup starts hidden until Get Started": 'id="phoneSignup" hidden' in callchat,
    "resilient Get Started controller is loaded": 'src="callchat-onboarding.js?' in callchat,
    "Get Started controller is included in offline shell": "'/callchat-onboarding.js'" in service_worker,
    "Get Started controller uses document-level capture for mobile taps": "addEventListener('click'" in Path("public/callchat-onboarding.js").read_text(encoding="utf-8") and "}, true);" in Path("public/callchat-onboarding.js").read_text(encoding="utf-8"),
    "Get Started exposes an accessible status message": 'id="callGetStartedStatus" role="status"' in callchat,
    "app sections unlock only after profile readiness": "rogo-call-profile-ready" in callchat and "__rogoCallProfileReady" in callchat,
    "country labels use validated name data, not undefined": "typeof country.name!=='string'" in callchat and "option.setAttribute('aria-label',item.name)" in callchat,
    "standalone install button is visibly available": 'id="installStandaloneApp"' in callchat and 'id="callchatInstallCard"' in callchat,
}.items():
    print(("PASS" if passed else "FAIL") + f": Call & Chat onboarding — {label}")
    if not passed:
        failures.append(f"Call & Chat onboarding: {label}")


# Every user-facing RoGo app entry point exposes the shared AI assistant.
ai_pages = {
    "All-in-One": Path("public/index.html"),
    "Rishta": Path("public/rishta.html"),
    "Earning welcome": Path("public/earning-welcome.html"),
    "Earning": Path("public/earning.html"),
    "Video": Path("public/video.html"),
    "Call & Chat": Path("public/callchat.html"),
    "Dunya & Akhirat": Path("public/akhirat.html"),
}
ai_script = Path("public/rogo-ai.js").read_text(encoding="utf-8")
for app, path in ai_pages.items():
    source = path.read_text(encoding="utf-8")
    passed = 'src="rogo-ai.js"' in source
    print(("PASS" if passed else "FAIL") + f": {app} — shared AI assistant script is loaded")
    if not passed:
        failures.append(f"{app}: shared AI assistant script is missing")

for label, passed in {
    "AI message launcher is present": "rogoAiChatLauncher" in ai_script and "AI میسج" in ai_script,
    "AI messages use the existing secure callable": "askRoGoAI({" in ai_script and "rogoAiAssistant" in ai_script,
    "voice input uses browser speech recognition": "SpeechRecognition" in ai_script and "recognition.lang='ur-PK'" in ai_script,
    "voice output uses speech synthesis": "SpeechSynthesisUtterance" in ai_script and "speechSynthesis.speak" in ai_script,
    "unsupported voice output is handled": "اس ڈیوائس پر آواز میں جواب دستیاب نہیں" in ai_script,
    "AI button identifies the current app": "'callchat.html':['callchat','RoGo Call & Chat']" in ai_script and "'earning-welcome.html':['earning','RoGo Earning']" in ai_script,
}.items():
    print(("PASS" if passed else "FAIL") + f": RoGo AI — {label}")
    if not passed:
        failures.append(f"RoGo AI: {label}")

backend = Path("functions/index.js").read_text(encoding="utf-8")
for label, passed in {
    "AI callable protects provider key with Firebase secret": "secrets: [ROGO_AI_API_KEY]" in backend,
    "AI endpoint limits per-actor request rate": "count >= 15" in backend,
    "AI system prompt uses selected app context": "You are the AI assistant inside " in backend,
}.items():
    print(("PASS" if passed else "FAIL") + f": RoGo AI backend — {label}")
    if not passed:
        failures.append(f"RoGo AI backend: {label}")


# The shared AI module must be refreshed for installed PWAs after an update.
sw_ai = Path("public/sw.js").read_text(encoding="utf-8")
for label, passed in {
    "service worker caches shared AI module": "'/rogo-ai.js'" in sw_ai,
    "service worker cache version refreshed for AI update": "const CACHE_NAME = 'rogo-shell-v136';" in sw_ai,
    "Earning welcome page has AI chat": 'src="rogo-ai.js"' in Path("public/earning-welcome.html").read_text(encoding="utf-8"),
}.items():
    print(("PASS" if passed else "FAIL") + f": RoGo AI cache — {label}")
    if not passed:
        failures.append(f"RoGo AI cache: {label}")
