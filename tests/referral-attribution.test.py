from pathlib import Path

gate = Path("public/auth-gate.js").read_text(encoding="utf-8")
rules = Path("firestore.rules").read_text(encoding="utf-8")
app = Path("public/app.js").read_text(encoding="utf-8")

checks = {
    "shared auth gate reads referral query parameter": "new URLSearchParams(location.search).get('ref')" in gate,
    "new email signups save referral attribution": "createUserWithEmailAndPassword(auth,email,password);await saveReferralForNewUser(credential.user)" in gate,
    "new phone signups save referral attribution only when Firebase marks them new": "getAdditionalUserInfo(credential)?.isNewUser" in gate and "await saveReferralForNewUser(credential.user)" in gate,
    "existing logins do not create referral attribution": "signInWithEmailAndPassword(auth,email,password);status('You are logged in.')" in gate,
    "self-referrals are rejected client-side": "inviterUid===user.uid" in gate,
    "referral document uses the expected schema": "uid:user.uid,inviterUid,status:'joined',joinedAt:serverTimestamp()" in gate,
    "Firestore requires a real active or approved inviter": "get(/databases/$(database)/documents/callProfiles/$(request.resource.data.inviterUid)).data.status == 'active'" in rules and "get(/databases/$(database)/documents/profiles/$(request.resource.data.inviterUid)).data.status == 'approved'" in rules,
    "Rishta legacy signup referral path remains present": "const inviterUid = new URLSearchParams(location.search).get('ref') || ''" in app,
}
failed = [name for name, passed in checks.items() if not passed]
for name, passed in checks.items():
    print(("PASS" if passed else "FAIL") + ": " + name)
if failed:
    raise SystemExit("Referral attribution audit failed: " + ", ".join(failed))
