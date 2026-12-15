from pathlib import Path

earning = Path("public/earning.html").read_text(encoding="utf-8")
indexes = Path("firestore.indexes.json").read_text(encoding="utf-8")
checks = {
    "Firestore order, limit, and cursor helpers imported": all(helper in earning for helper in ["getDoc","getCountFromServer","orderBy","limit","startAfter","serverTimestamp"]),
    "referral team query capped and newest first": "where('inviterUid','==',current.uid),orderBy('joinedAt','desc')" in earning and "constraints.push(limit(50))" in earning,
    "team members support cursor pagination": "async function loadTeam(append=false)" in earning and "constraints.push(startAfter(teamCursor))" in earning and "id=\"loadMoreTeam\"" in earning,
    "team growth reports seven and thirty days using bounded aggregates": "now-30*24*60*60*1000" in earning and "now-7*24*60*60*1000" in earning and "where('joinedAt','>=',since30)" in earning and "where('joinedAt','>=',since7)" in earning and "گزشتہ 7 دن" in earning and "گزشتہ 30 دن" in earning,
    "team pagination exposes completion state": "teamHasMore=team.size===50" in earning and "button.hidden=!teamHasMore" in earning,
    "team total count uses a bounded aggregate query": "getCountFromServer(query(collection(db,'referrals'),where('inviterUid','==',current.uid)))" in earning and "براہِ راست ٹیم ممبرز" in earning,
    "active tasks capped and newest first": "where('active','==',true),orderBy('createdAt','desc'),limit(50)" in earning,
    "submission history capped and newest first": "collection(db,'earningSubmissions'),where('uid','==',current.uid),orderBy('createdAt','desc'),limit(50)" in earning,
    "wallet transaction history capped and newest first": "collection(db,'earningTransactions'),where('uid','==',current.uid),orderBy('createdAt','desc'),limit(50)" in earning,
    "withdrawal history capped and newest first": "collection(db,'earningWithdrawals'),where('uid','==',current.uid),orderBy('createdAt','desc'),limit(50)" in earning,
    "referral composite index declared": '"collectionGroup": "referrals"' in indexes,
    "task composite index declared": '"collectionGroup": "earningTasks"' in indexes,
    "submission composite index declared": '"collectionGroup": "earningSubmissions"' in indexes,
    "transaction composite index declared": '"collectionGroup": "earningTransactions"' in indexes,
    "withdrawal composite index declared": '"collectionGroup": "earningWithdrawals"' in indexes,
    "earning report minimum matches Firestore rules": "wordCount<10" in earning and "کم از کم 10 الفاظ" in earning,
    "earning report error message matches its ten-word validation": "شکایت کم از کم 10 الفاظ" in earning,
    "withdrawal request remains disabled pending secure payout": 'id="withdraw" disabled' in earning,
}
failed = [name for name, passed in checks.items() if not passed]
for name, passed in checks.items():
    print(("PASS" if passed else "FAIL") + ": " + name)
if failed:
    raise SystemExit("RoGo Earning bounded-read audit failed: " + ", ".join(failed))
