from pathlib import Path

admin = Path("public/earning-admin.html").read_text(encoding="utf-8")
checks = {
    "earning task list is capped at 100": "query(collection(db,'earningTasks'),limit(100))" in admin,
    "pending task submissions are capped at 100": "where('status','==','pending'),limit(100)" in admin,
    "pending video moderation queue is capped at 100": "collection(db,'videoPosts'),where('status','==','pending'),limit(100)" in admin,
    "video reports are capped at 100": "collection(db,'reports'),where('module','==','video'),limit(100)" in admin,
    "pending withdrawal queue is capped at 100": "collection(db,'earningWithdrawals'),where('status','==','pending'),limit(100)" in admin,
    "task list displays its cap": "موجودہ کام (زیادہ سے زیادہ 100)" in admin,
    "submission queue displays its cap": "کام کی درخواستیں (زیرِ جائزہ، زیادہ سے زیادہ 100)" in admin,
    "video queue displays its cap": "ویڈیو منظوری کی درخواستیں (زیرِ جائزہ، زیادہ سے زیادہ 100)" in admin,
    "reports queue displays its cap": "ویڈیو اور دیگر شکایات (زیادہ سے زیادہ 100)" in admin,
    "withdrawal queue displays its cap": "رقم نکلوانے کی درخواستیں (زیرِ جائزہ، زیادہ سے زیادہ 100)" in admin,
}
failed = [name for name, passed in checks.items() if not passed]
for name, passed in checks.items():
    print(("PASS" if passed else "FAIL") + ": " + name)
if failed:
    raise SystemExit("RoGo Earning admin bounded queue audit failed: " + ", ".join(failed))
