from pathlib import Path

chat = Path("public/callchat.html").read_text(encoding="utf-8")
worker = Path("public/sw.js").read_text(encoding="utf-8")
workflow = Path(".github/workflows/rogo-checks.yml").read_text(encoding="utf-8")

checks = {
    "phone OTP registration flow exists": "signInWithPhoneNumber" in chat and "RecaptchaVerifier" in chat and "confirm(otp)" in chat,
    "Call profile is saved only after verified phone auth": "callProfiles" in chat and "user.phoneNumber" in chat,
    "OTP is bound to the exact number that received the SMS": "pendingPhoneE164" in chat and "getFullPhone()!==pendingPhoneE164" in chat,
    "SMS resend has a 30-second cooldown": "phoneResendUntil=Date.now()+30000" in chat and "دوبارہ تصدیقی پیغام بھیجیں" in chat,
    "global country calling-code dataset is loaded": 'src="./country-codes.js"' in chat and "ROGO_COUNTRY_CODES" in chat,
    "global country selector is searchable by country or dial code": "phoneCountrySearch" in chat and "renderPhoneCountries(countrySearch.value)" in chat,
    "Pakistan remains the default calling code": "item.iso==='PK'&&item.dialCode==='+92'" in chat,
    "country calling codes support E.164 length limits": "number.length<6||code.length-1+number.length>15" in chat,
    "country data contains broad global coverage": Path("public/country-codes.js").exists() and "Pakistan" in Path("public/country-codes.js").read_text(encoding="utf-8") and "United States" in Path("public/country-codes.js").read_text(encoding="utf-8"),
    "country dial data includes shared numbering-plan prefixes": '"iso":"US","codes":["+1"]' in Path("public/country-codes.js").read_text(encoding="utf-8") and '"iso":"CA","codes":["+1"]' in Path("public/country-codes.js").read_text(encoding="utf-8") and '"iso":"JM","codes":["+1876"]' in Path("public/country-codes.js").read_text(encoding="utf-8"),
    "extended territory dial prefixes fit the selector": 'maxlength="7" autocomplete="tel-country-code" readonly' in chat and '[0-9]{0,5}' in chat,
    "country data covers more than 240 countries and territories": Path("public/country-codes.js").read_text(encoding="utf-8").count('"iso":') >= 240,
    "verified phone number fields lock after OTP confirmation": "$('phoneCountryCode').disabled=true" in chat and "$('phoneNumber').disabled=true" in chat,
    "chat is gated until profile is complete": "callProfileReady" in chat,
    "new phone users can see the profile form after OTP": "$('callProfileStep').hidden=profile.exists()" in chat and "$('phoneStep').hidden=true" in chat,
    "Firestore bounded listener helper imported": "limitToLast" in chat,
    "live chat keeps only latest 100 messages": "orderBy('createdAt'),limitToLast(100)" in chat,
    "message window is disclosed to users": "تازہ ترین 100 پیغامات" in chat,
    "conversation search filters the loaded message window": "messageSearch" in chat and "currentMessages.filter" in chat,
    "conversation export includes text and attachment names": "function conversationText()" in chat and "attachmentName" in chat and "rogo-chat-" in chat,
    "conversation copy uses the clipboard with error handling": "navigator.clipboard.writeText(conversationText())" in chat and "Conversation copy failed" in chat,
    "chat has a useful empty state and no-result state": "ابھی کوئی پیغام نہیں؛ گفتگو شروع کریں۔" in chat and "کوئی پیغام نہیں ملا۔" in chat,
    "message bubbles display the Firestore timestamp": "m.createdAt?.toDate" in chat and "toLocaleString()" in chat,
    "group chat supports member-only text messages": "groupChats',activeRoom,'messages" in chat and "roomType==='group'" in chat,
    "group chat validates members and caps membership at 20": "members.length>20" in chat and "INVALID_MEMBER" in chat,
    "group member IDs accept newline, comma, or semicolon separators": "split(/[\\n,;]+/)" in chat,
    "group chat lists only the signed-in user's memberships": "where('memberUids','array-contains',me.uid)" in chat,
    "group list reads are capped at 30": "where('memberUids','array-contains',me.uid),limit(30)" in chat,
    "group message listener is capped at 100": "collection(db,'groupChats',room,'messages'),orderBy('createdAt'),limitToLast(100)" in chat,
    "group chat clearly rejects file attachments": "file&&roomType==='group'" in chat and "گروپ میں فی الحال صرف ٹیکسٹ پیغام" in chat,
    "group chat identifies each sender": "رکن: '+m.uid" in chat,
    "group conversation export identifies non-owner senders": "roomType==='group'?'رکن '+m.uid" in chat,
    "group chat static controls are bilingual": 'data-en="Group chats"' in chat and 'data-en="Create group"' in chat and "Files and voice notes are not available in groups yet." in chat,
    "group owner can rename a group using an owner-only update": "id=\"renameGroup\"" in chat and "updateDoc(doc(db,'groupChats',room)" in chat,
    "attachment preview validates allowed MIME types and 10 MB size": "attachmentPreview" in chat and "allowed.includes(file.type)" in chat and "file.size>10*1024*1024" in chat,
    "attachment preview supports image thumbnails and remove action": "بھیجنے سے پہلے تصویر کا پیش منظر" in chat and "منسلکہ ہٹائیں" in chat,
    "attachment object URLs are revoked when cleared": "URL.revokeObjectURL(attachmentPreviewUrl)" in chat,
    "channel discovery shows the newest 40 channels": "orderBy('createdAt','desc'),limit(40)" in chat,
    "channel timelines show the newest 30 posts": "orderBy('createdAt','desc'),limit(30)" in chat,
    "channel follow control checks existing membership": "getDoc(followRef)" in chat,
    "channel follow control supports unfollow": "deleteDoc(followRef)" in chat and "فالو ختم کریں" in chat,
    "channel discovery includes local name and handle search": "rogoChannelSearch" in chat and "card.dataset.search" in chat,
    "channel search filters rendered results without extra reads": "cards=[...$('rogoChannelList').children]" in chat and "card.hidden=!match" in chat,
    "report minimum matches Firestore rule": "wordCount<10" in chat and "کم از کم 10 الفاظ" in chat,
    "send button remains disabled after sign-out or block during a pending send": "finally{$('send').disabled=!(room&&me&&(roomType==='group'||peer))}" in chat,

    "message composer shows live character count and grows with content": 'id="messageLength"' in chat and "function updateMessageLength()" in chat and "Math.min(field.scrollHeight,180)" in chat,
    "message length counter refreshes after send and chat close": "updateMessageLength()" in chat and "$('groupRosterList').replaceChildren()" in chat,
    "Enter sends chat message while Shift+Enter keeps newline": "event.key==='Enter'&&!event.shiftKey&&!event.isComposing" in chat and "$('send').click()" in chat,
    "group roster has a copy-members action": 'id="copyGroupMembers"' in chat and "navigator.clipboard.writeText" in chat and "ids.join(" in chat,
    "composer character counter has compact visual styling": "#messageLength{margin:2px 4px 10px" in chat,
    "group roster panel is present": 'id="groupRosterList"' in chat,
    "group roster uses existing member IDs and labels owner/current user": "function renderGroupRoster(data)" in chat and "uid===data.ownerUid?'گروپ مالک'" in chat and "uid===me?.uid?'آپ'" in chat,
    "group roster does not fetch member profiles": "renderGroupRoster(data);currentMessages=[];" in chat,
    "group search is available in the UI": 'id="groupChatSearch"' in chat,
    "group search filters already-loaded groups without extra reads": "card.dataset.search=[data.name,...(data.memberUids||[])].join(' ').toLocaleLowerCase()" in chat and "groupChatSearch').addEventListener('input'" in chat,
    "close chat control exists": 'id="closeChatRoom"' in chat,
    "close chat stops live listener and clears active room": "if(unsub){unsub();unsub=null}room=null;peer=null;roomType='direct'" in chat,
    "service worker cache version refreshed": "rogo-shell-v52" in worker,
    "chat history audit runs in CI": "tests/callchat-pagination.test.py" in workflow,
}
failed = [name for name, passed in checks.items() if not passed]
for name, passed in checks.items():
    print(("PASS" if passed else "FAIL") + ": " + name)
if failed:
    raise SystemExit("RoGo Call & Chat audit failed: " + ", ".join(failed))
