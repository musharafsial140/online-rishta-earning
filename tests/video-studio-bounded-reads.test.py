from pathlib import Path

studio = Path("public/video-studio.js").read_text(encoding="utf-8")
worker = Path("public/sw.js").read_text(encoding="utf-8")
workflow = Path(".github/workflows/rogo-checks.yml").read_text(encoding="utf-8")

checks = {
    "video likes use exact aggregate totals": "getCountFromServer(collection(db,'videoPosts',item.id,'likes'))" in studio and "let likeCount=likeCountSnap.data().count" in studio,
    "comment query reads only newest ten": "orderBy('createdAt','desc'),limit(10)" in studio,
    "newest comments render in chronological order": "commentDocs.docs.slice().reverse()" in studio,
    "own upload history is capped at twenty": "where('videoType', '==', 'upload'), orderBy('createdAt', 'desc')" in studio and "constraints.push(limit(20))" in studio,
    "subscriber totals are cached per channel during feed rendering": "const subscriberCountCache = new Map()" in studio and "subscriberCountCache.get(v.uid)" in studio and "subscriberCountCache.set(v.uid, count.data().count)" in studio,
    "public video cards show exact subscriber aggregate totals": "getCountFromServer(subscribersRef)" in studio and "سبسکرائبرز: " in studio,
    "subscription toggle refreshes count and accessible label": "await getCountFromServer(subscribersRef)" in studio and "aria-label" in studio,
    "subscriber total uses Firestore aggregate count instead of a capped sample": "getCountFromServer(collection(db, 'videoChannels', currentUser.uid, 'subscribers'))" in studio,
    "subscriber count label identifies the exact total": "کل سبسکرائبرز" in studio,
    "service worker cache refreshed": bool(__import__("re").search(r"const CACHE_NAME = 'rogo-shell-v[0-9]+';", worker)),
    "own uploads have independent cursor pagination": "async function loadOwnUploads(mine, append = false)" in studio and "if (ownCursor) constraints.push(startAfter(ownCursor))" in studio and "constraints.push(limit(20))" in studio,
    "feed pagination does not duplicate own upload history": "if (!append) await loadOwnUploads(mine, false);" in studio,
    "own uploads expose a load-more control": "مزید اپلوڈز دیکھیں" in studio and "rogo-own-load-more" in studio,
    "sign-out clears private creator data": "if (!user && ui)" in studio and "ui.mine.replaceChildren()" in studio and "ui.channelName.value = ''" in studio,
    "video search includes channel display names and handles": "card.dataset.videoSearch = ((card.dataset.videoSearch || '') + ' ' + (channel.channelName || '') + ' ' + (channel.handle || '')).toLowerCase()" in studio,
    "creator studio audit runs in CI": "tests/video-studio-bounded-reads.test.py" in workflow,
}
failed = [name for name, passed in checks.items() if not passed]
for name, passed in checks.items():
    print(("PASS" if passed else "FAIL") + ": " + name)
if failed:
    raise SystemExit("RoGo Video Creator Studio audit failed: " + ", ".join(failed))
