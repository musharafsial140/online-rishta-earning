from pathlib import Path

video = Path("public/video.html").read_text(encoding="utf-8")

checks = {
    "video report minimum matches Firestore rule": "wordCount<10" in video and "کم از کم 10 الفاظ" in video,
    "bounded page size": "const PAGE_SIZE=20" in video,
    "Firestore limit applied to public feed": "orderBy('createdAt','desc'),limit(PAGE_SIZE)" in video,
    "public feed uses cursor pagination": "startAfter(feedCursor)" in video,
    "creator history is bounded": "startAfter(mineCursor)" in video and "where('uid','==',user.uid)" in video,
    "load more feed control": 'id="loadMoreFeed"' in video and "loadFeed()" in video,
    "load more creator history control": 'id="loadMoreMine"' in video and "loadMine()" in video,
    "pagination buttons disabled during fetch": "btn.disabled=true" in video and "btn.disabled=false" in video,
    "video approval filter retained": "where('status','==','approved')" in video,
    "live remains explicitly unavailable pending safety review": "Live بند رہے گی" in video,
    "external video URLs remain HTTPS-host allowlisted": "u.protocol==='https:'" in video and "allowedVideoHosts.has" in video,
}
failed = [name for name, passed in checks.items() if not passed]
for name, passed in checks.items():
    print(("PASS" if passed else "FAIL") + ": " + name)
if failed:
    raise SystemExit("RoGo Video pagination audit failed: " + ", ".join(failed))
