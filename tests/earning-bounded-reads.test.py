from pathlib import Path

earning = Path("public/earning.html").read_text(encoding="utf-8")
indexes = Path("firestore.indexes.json").read_text(encoding="utf-8")
checks = {
    "Firestore order and limit helpers imported": "getDoc,orderBy,limit,serverTimestamp" in earning,
    "referral team query capped and newest first": "where('inviterUid','==',current.uid),orderBy('joinedAt','desc'),limit(50)" in earning,
    "team count label describes displayed page": "ممبرز دکھائے گئے (زیادہ سے زیادہ 50)" in earning,
    "active tasks capped and newest first": "where('active','==',true),orderBy('createdAt','desc'),limit(50)" in earning,
    "submission history capped and newest first": "collection(db,'earningSubmissions'),where('uid','==',current.uid),orderBy('createdAt','desc'),limit(50)" in earning,
    "wallet transaction history capped and newest first": "collection(db,'earningTransactions'),where('uid','==',current.uid),orderBy('createdAt','desc'),limit(50)" in earning,
    "withdrawal history capped and newest first": "collection(db,'earningWithdrawals'),where('uid','==',current.uid),orderBy('createdAt','desc'),limit(50)" in earning,
    "referral composite index declared": '"collectionGroup": "referrals"' in indexes,
    "task composite index declared": '"collectionGroup": "earningTasks"' in indexes,
    "submission composite index declared": '"collectionGroup": "earningSubmissions"' in indexes,
    "transaction composite index declared": '"collectionGroup": "earningTransactions"' in indexes,
    "withdrawal composite index declared": '"collectionGroup": "earningWithdrawals"' in indexes,
    "withdrawal request remains disabled pending secure payout": 'id="withdraw" disabled' in earning,
}
failed = [name for name, passed in checks.items() if not passed]
for name, passed in checks.items():
    print(("PASS" if passed else "FAIL") + ": " + name)
if failed:
    raise SystemExit("RoGo Earning bounded-read audit failed: " + ", ".join(failed))
