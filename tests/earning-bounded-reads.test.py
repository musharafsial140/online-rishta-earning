from pathlib import Path

earning = Path("public/earning.html").read_text(encoding="utf-8")
checks = {
    "Firestore limit helper imported": "getDoc,limit,serverTimestamp" in earning,
    "referral team query capped": "where('inviterUid','==',current.uid),limit(50)" in earning,
    "team count label describes displayed page": "ممبرز دکھائے گئے (زیادہ سے زیادہ 50)" in earning,
    "active tasks capped": "where('active','==',true),limit(50)" in earning,
    "submission history capped": "where('uid','==',current.uid),limit(50)" in earning,
    "wallet transaction history capped": "collection(db,'earningTransactions'),where('uid','==',current.uid),limit(50)" in earning,
    "withdrawal history capped": "collection(db,'earningWithdrawals'),where('uid','==',current.uid),limit(50)" in earning,
    "withdrawal request remains disabled pending secure payout": 'id="withdraw" disabled' in earning,
}
failed=[name for name,passed in checks.items() if not passed]
for name,passed in checks.items(): print(("PASS" if passed else "FAIL")+": "+name)
if failed: raise SystemExit("RoGo Earning bounded-read audit failed: "+", ".join(failed))
