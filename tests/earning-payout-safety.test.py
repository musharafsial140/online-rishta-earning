from pathlib import Path

earning = Path("public/earning.html").read_text(encoding="utf-8")
admin = Path("public/earning-admin.html").read_text(encoding="utf-8")
rules = Path("firestore.rules").read_text(encoding="utf-8")
rules_test = Path("tests/firestore.rules.test.mjs").read_text(encoding="utf-8")

checks = {
    "deposit instructions clearly say deposits are closed": "ڈپازٹ فی الحال بند ہے" in earning,
    "withdrawal submission stays disabled in the public app": '<button id="withdraw" disabled>' in earning,
    "disabled withdrawal notice tells users not to send money": "فی الحال رقم نکلوانے کی نئی درخواستیں بند ہیں" in earning,
    "supported payout choices are disclosed without claiming automatic transfer": all(f"<option>{name}</option>" in earning for name in ["JazzCash", "EasyPaisa", "Bank Transfer"]),
    "admin queue is limited to 100 pending requests": "collection(db,'earningWithdrawals'),where('status','==','pending'),limit(100)" in admin,
    "admin must confirm real transfer before marking paid": "کیا آپ نے اس درخواست کی پوری رقم واقعی صارف کے اکاؤنٹ میں بھیج دی ہے؟" in admin,
    "admin validates payout destination and method": "!['JazzCash','EasyPaisa','Bank Transfer'].includes(method)" in admin,
    "payout review stores authenticated reviewer": "reviewedBy:auth.currentUser.uid" in admin,
    "rules restrict payout review to audited fields": "hasOnly(['status','reviewedAt','reviewedBy'])" in rules,
    "rules bind reviewer to signed-in admin": "request.resource.data.reviewedBy == request.auth.uid" in rules,
    "emulator tests cover admin-only payout review": "assertFails(updateDoc(doc(stranger, 'earningWithdrawals/seeded-review-test')" in rules_test and "assertSucceeds(updateDoc(doc(admin, 'earningWithdrawals/seeded-review-test')" in rules_test,
}
failed = [name for name, passed in checks.items() if not passed]
for name, passed in checks.items():
    print(("PASS" if passed else "FAIL") + ": " + name)
if failed:
    raise SystemExit("RoGo Earning payout safety audit failed: " + ", ".join(failed))
