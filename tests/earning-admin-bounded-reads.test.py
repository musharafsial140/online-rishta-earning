from pathlib import Path

admin = Path("public/earning-admin.html").read_text(encoding="utf-8")
checks = {
    "admin referral query sorts newest first": "orderBy('joinedAt','desc')" in admin,
    "admin referral query is capped at 200": "limit(200)" in admin,
    "admin referral query uses bounded Firestore query": "query(collection(db,'referrals'),orderBy('joinedAt','desc'),limit(200))" in admin,
    "admin UI clearly labels recent bounded sample": "حالیہ ریفرل اندراجات (زیادہ سے زیادہ 200)" in admin,
    "CSV export is based on bounded referral results": "referralExportRows=refs.docs.map" in admin,
}
failed = [name for name, passed in checks.items() if not passed]
for name, passed in checks.items():
    print(("PASS" if passed else "FAIL") + ": " + name)
if failed:
    raise SystemExit("RoGo Earning admin bounded-read audit failed: " + ", ".join(failed))
