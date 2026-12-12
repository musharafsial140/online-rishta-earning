from pathlib import Path

chat = Path("public/callchat.html").read_text(encoding="utf-8")
worker = Path("public/sw.js").read_text(encoding="utf-8")
workflow = Path(".github/workflows/rogo-checks.yml").read_text(encoding="utf-8")

checks = {
    "phone OTP registration flow exists": "signInWithPhoneNumber" in chat and "RecaptchaVerifier" in chat and "confirm(otp)" in chat,
    "Call profile is saved only after verified phone auth": "callProfiles" in chat and "user.phoneNumber" in chat,
    "OTP is bound to the exact number that received the SMS": "pendingPhoneE164" in chat and "getFullPhone()!==pendingPhoneE164" in chat,\n    "SMS resend has a 30-second cooldown": "phoneResendUntil=Date.now()+30000" in chat and "دوبارہ SMS بھیجیں" in chat,
    "verified phone number fields lock after OTP confirmation": "$('phoneCountryCode').disabled=true" in chat and "$('phoneNumber').disabled=true" in chat,
    "chat is gated until profile is complete": "callProfileReady" in chat,
    "Firestore bounded listener helper imported": "limitToLast" in chat,
    "live chat keeps only latest 100 messages": "orderBy('createdAt'),limitToLast(100)" in chat,
    "message window is disclosed to users": "تازہ ترین 100 پیغامات" in chat,
    "report minimum matches Firestore rule": "wordCount<10" in chat and "کم از کم 10 الفاظ" in chat,
    "send button remains disabled after sign-out or block during a pending send": "finally{$('send').disabled=!(room&&me&&peer)}" in chat,

    "service worker cache version refreshed": "rogo-shell-v27" in worker,
    "chat history audit runs in CI": "tests/callchat-pagination.test.py" in workflow,
}
failed = [name for name, passed in checks.items() if not passed]
for name, passed in checks.items():
    print(("PASS" if passed else "FAIL") + ": " + name)
if failed:
    raise SystemExit("RoGo Call & Chat audit failed: " + ", ".join(failed))
