from pathlib import Path

studio = Path("public/video-studio.js").read_text(encoding="utf-8")

checks = {
    "video duration metadata must be finite and positive": "Number.isFinite(probe.duration) || probe.duration <= 0" in studio,
    "Shorts are limited to three minutes": "format.value === 'short' && probe.duration > 180" in studio,
    "Shorts must be portrait or square": "format.value === 'short' && probe.videoWidth / probe.videoHeight > 1.05" in studio,
    "Long videos remain available without the Shorts-only duration cap": "format.value === 'short' && probe.duration > 180" in studio and "format.value === 'long' && probe.duration > 180" not in studio,
    "preview object URL is released after metadata validation": studio.count("URL.revokeObjectURL(previewUrl)") >= 4,
}
failed = [name for name, passed in checks.items() if not passed]
for name, passed in checks.items():
    print(("PASS" if passed else "FAIL") + ": " + name)
if failed:
    raise SystemExit("RoGo Video format validation audit failed: " + ", ".join(failed))
