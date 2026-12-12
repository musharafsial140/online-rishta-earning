from pathlib import Path

studio = Path("public/video-studio.js").read_text(encoding="utf-8")
worker = Path("public/sw.js").read_text(encoding="utf-8")
workflow = Path(".github/workflows/rogo-checks.yml").read_text(encoding="utf-8")

checks = {
    "video likes query is capped": "collection(db,'videoPosts',item.id,'likes'),limit(500)" in studio,
    "comment query reads only newest ten": "orderBy('createdAt','desc'),limit(10)" in studio,
    "newest comments render in chronological order": "commentDocs.docs.slice().reverse()" in studio,
    "own upload history is capped at twenty": "orderBy('createdAt', 'desc'), limit(20)" in studio,
    "subscriber count query is capped": "collection(db, 'videoChannels', currentUser.uid, 'subscribers'), limit(500)" in studio,
    "subscriber cap is disclosed as 500 plus": "'500+'" in studio,
    "service worker cache refreshed": "rogo-shell-v19" in worker,
    "creator studio audit runs in CI": "tests/video-studio-bounded-reads.test.py" in workflow,
}
failed = [name for name, passed in checks.items() if not passed]
for name, passed in checks.items():
    print(("PASS" if passed else "FAIL") + ": " + name)
if failed:
    raise SystemExit("RoGo Video Creator Studio audit failed: " + ", ".join(failed))
