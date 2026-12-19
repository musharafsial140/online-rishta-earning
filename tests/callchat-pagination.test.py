from pathlib import Path

chat = Path("public/callchat.html").read_text(encoding="utf-8")
storage = Path("storage.rules").read_text(encoding="utf-8")
rules = Path("firestore.rules").read_text(encoding="utf-8")
worker = Path("public/sw.js").read_text(encoding="utf-8")
workflow = Path(".github/workflows/rogo-checks.yml").read_text(encoding="utf-8")

checks = {
    "Gmail link and Google are the active new-account methods": "sendSignInLinkToEmail(auth,email,emailLinkSettings())" in chat and "signInWithPopup(auth,rogoGoogleProvider)" in chat,
    "Call profile is saved only after verified email or phone or trusted Worker claims": "identityToken.claims.phone_verified===true" in chat and "identityToken.claims.phone_e164" in chat and "photoUrl:'' ,photoPath" not in chat and "photoUrl:'',photoPath,status:'active'" in chat,
    "New account Get Started opens phone verification directly": "window.__rogoCallAuthIntent='create';window.__rogoCallAuthChosen=false;try{await clearPreviousAccount();render('phone')" in Path("public/callchat-onboarding.js").read_text(encoding="utf-8"),
    "phone entry keeps the Pakistani leading-zero example": 'placeholder="03416994240"' in chat and 'id="phoneNumber"' in chat,
    "global country calling-code dataset is loaded": 'src="./country-codes.js"' in chat and "ROGO_COUNTRY_CODES" in chat,
    "profile name page is shown after verified sign-in": 'id="callProfileNameStep"' in chat and "$('callProfileNameStep').hidden=false" in chat and "workerPhoneVerified" in chat,
    "Pakistan country calling data remains available": "item.iso==='PK'&&item.dialCode==='+92'" in chat,
    "verified Gmail is read from Firebase Auth": "user.emailVerified" in chat and "user.email.toLowerCase().endsWith('@gmail.com')" in chat,
    "country data contains broad global coverage": Path("public/country-codes.js").exists() and "Pakistan" in Path("public/country-codes.js").read_text(encoding="utf-8") and "United States" in Path("public/country-codes.js").read_text(encoding="utf-8"),
    "country dial data includes shared numbering-plan prefixes": '"iso":"US","codes":["+1"]' in Path("public/country-codes.js").read_text(encoding="utf-8") and '"iso":"CA","codes":["+1"]' in Path("public/country-codes.js").read_text(encoding="utf-8") and '"iso":"JM","codes":["+1876"]' in Path("public/country-codes.js").read_text(encoding="utf-8"),
    "extended territory dial prefixes fit the selector": 'maxlength="8"' in chat and '[0-9]{0,6}' in chat,
    "country data covers more than 240 countries and territories": Path("public/country-codes.js").read_text(encoding="utf-8").count('"iso":') >= 240,
    "profile save requires a verified email, Firebase phone, or trusted Worker phone claim": "identityToken.claims.phone_verified===true" in chat and "identityToken.claims.phone_e164" in chat,
    "chat is gated until profile is complete": "callProfileReady" in chat,
    "verified users can see the separate profile stages": "$('callProfileNameStep').hidden=false" in chat and "callProfileAboutStep" in chat and "callProfileReviewStep" in chat,
    "Firestore bounded listener helper imported": "limitToLast" in chat,
    "live chat keeps only latest 100 messages": "orderBy('createdAt'),limitToLast(100)" in chat,
    "message window is disclosed to users": "تازہ ترین 100 پیغامات" in chat,
    "conversation search filters the loaded message window": "messageSearch" in chat and "currentMessages.filter" in chat,
    "conversation export includes text and attachment names": "function conversationText()" in chat and "attachmentName" in chat and "rogo-chat-" in chat,
    "conversation copy uses the clipboard with error handling": "navigator.clipboard.writeText(conversationText())" in chat and "Conversation copy failed" in chat,
    "chat has a useful empty state and no-result state": "ابھی کوئی پیغام نہیں؛ گفتگو شروع کریں۔" in chat and "کوئی پیغام نہیں ملا۔" in chat,
    "direct and group messages identify the sender": "async function getMessageSenderName(uid)" in chat and "doc(db,'callProfiles',uid)" in chat and "doc(db,'profiles',uid)" in chat and "sender.textContent=name+(roomType==='group'?' · گروپ':'')" in chat and "mine?'آپ'" in chat,
    "individual message bubbles have copy actions with clipboard error handling": "پیغام کاپی کریں" in chat and "navigator.clipboard.writeText(m.text)" in chat and "Single message copy failed" in chat,
    "message bubbles display the Firestore timestamp": "m.createdAt?.toDate" in chat and "toLocaleString()" in chat,
    "group chat supports member-only text messages": "groupChats',activeRoom,'messages" in chat and "roomType==='group'" in chat,
    "group chat validates members and caps membership at 20": "members.length>20" in chat and "INVALID_MEMBER" in chat,
    "group member IDs accept newline, comma, or semicolon separators": "split(/[\\n,;]+/)" in chat,
    "group chat lists only the signed-in user's memberships": "where('memberUids','array-contains',me.uid)" in chat,
    "group list reads are capped at 30": "where('memberUids','array-contains',me.uid),limit(30)" in chat,
    "direct message listeners ignore stale room snapshots and errors": "const activeRoom=room;watchRogoCallDocuments(activeRoom);" in chat and "if(room!==activeRoom||roomType!=='direct')return;liveMessageDocs=s.docs;canLoadOlderMessages=s.size===100;refreshMessageWindow()" in chat and "if(room!==activeRoom||roomType!=='direct')return;console.error('RoGo chat listener failed:'" in chat,
    "group message listeners ignore stale room snapshots and errors": "if(room!==id||roomType!=='group')return;liveMessageDocs=snap.docs;canLoadOlderMessages=snap.size===100;refreshMessageWindow()" in chat and "if(room!==id||roomType!=='group')return;console.error('Group messages failed:'" in chat,
    "group message listener is capped at 100": "collection(db,'groupChats',id,'messages'),orderBy('createdAt'),limitToLast(100)" in chat,
    "group chat supports bounded file attachments": "activeRoomType==='group'?'groupChatAttachments/'" in chat and "file.size>10*1024*1024" in chat and "match /groupChatAttachments/" in storage,
    "group chat identifies each sender": "roomType==='group'?'گروپ رکن':'دوسرا صارف'" in chat and "name+(roomType==='group'?' · گروپ':'')" in chat,
    "group conversation export identifies non-owner senders": "roomType==='group'?'رکن '+m.uid" in chat,
    "group chat static controls are bilingual": 'data-en="Group chats"' in chat and 'data-en="Create group"' in chat and "Members can send text, images, videos, PDFs, audio, and voice notes up to 10 MB." in chat,
    "group owner can rename a group using an owner-only update": "id=\"renameGroup\"" in chat and "updateDoc(doc(db,'groupChats',room)" in chat,
    "attachment preview validates allowed MIME types and 10 MB size": "attachmentPreview" in chat and "allowed.includes(file.type)" in chat and "file.size>10*1024*1024" in chat,
    "attachment preview supports image thumbnails and remove action": "بھیجنے سے پہلے تصویر کا پیش منظر" in chat and "منسلکہ ہٹائیں" in chat,
    "attachment object URLs are revoked when cleared": "URL.revokeObjectURL(attachmentPreviewUrl)" in chat,
    "channel list has a manual refresh action": 'id="refreshRogoChannels"' in chat and "loadRogoChannels({reset:true});filterRogoChannels()" in chat,
    "channel search provides an explicit no-results state": 'id="rogoChannelNoResults"' in chat and "visible>0||cards.length===0" in chat,
    "channel post timeline displays timestamps and an empty state": "stamp.toLocaleString()" in chat and "اس چینل پر ابھی کوئی پوسٹ نہیں۔" in chat,
    "channel posts can be copied with clipboard error handling": "پوسٹ کاپی کریں" in chat and "navigator.clipboard.writeText(post.text||'')" in chat and "Channel post copy failed" in chat,
    "channel empty collection resets stale search status": "$('rogoChannelSearchStatus').textContent='ابھی کوئی چینل موجود نہیں۔'" in chat,
    "channel handle can be copied for sharing": "چینل شناخت کاپی کریں" in chat and "navigator.clipboard.writeText('@'+data.handle)" in chat and "Channel handle copy failed" in chat,
    "channel owner can replace their own bounded avatar": "چینل کی تصویر تبدیل کریں" in chat and "uploadBytes(imageRef,nextImage" in chat and "data:imageUrl" not in chat and "Object.assign(data,imageUpdate)" in chat,
    "channel avatar replacement is storage-owner restricted": "allow update: if signedIn() && request.auth.uid == uid && channelExists()" in storage and "channelData().imagePath == 'rogoChannelImages/' + uid + '/' + channelId" in storage,
    "channel creation supports optional bounded image upload": 'id="rogoChannelImage"' in chat and "selectedImage.size>2*1024*1024" in chat and "uploadBytes(imageRef,selectedImage" in chat and "getDownloadURL(imageRef)" in chat,
    "channel image storage is owner-only and image-type bounded": "match /rogoChannelImages/{uid}/{channelId}" in storage and "channelData().ownerUid == uid" in storage and "request.resource.size <= 2 * 1024 * 1024" in storage,
    "channel image metadata is constrained in Firestore rules": "imagePath" in rules and "firebasestorage\\\\.googleapis" in rules and "request.resource.data.get('imagePath','')" in rules,
    "channel document ID must equal its unique handle": "channelId == request.resource.data.handle" in rules,
    "followers cannot be created under a missing channel": "exists(/databases/$(database)/documents/callChannels/$(channelId))" in rules and "data.handle == channelId" in rules,
    "nested channel records are hidden when parent channel is missing": "allow read: if signedIn() && exists(/databases/$(database)/documents/callChannels/$(channelId))" in rules,
    "client channel deletion is blocked until safe cascade cleanup exists": "allow delete: if false; // Prevent orphaned subcollections" in rules,
    "Call & Chat KYC remains locked and has no document upload control": 'id="rogoKycPanel"' in chat and 'disabled aria-disabled="true"' in chat and "KYC is fully locked for now." in chat and '<input' not in chat.split('id="rogoKycPanel"',1)[1].split('</section>',1)[0],
    "channel owner can delete their own posts with confirmation": "اپنی پوسٹ حذف کریں" in chat and "if(!confirm('کیا آپ واقعی یہ پوسٹ حذف کرنا چاہتے ہیں؟'))return" in chat and "deleteDoc(doc(db,'callChannels',id,'posts',p.id))" in chat,
    "channel post delete is restricted to its owner in Firestore": "allow delete: if signedIn()" in rules and "resource.data.ownerUid == request.auth.uid" in rules,
    "channel post composer exposes a live character counter": 'id="rogoChannelPostLength"' in chat and "updateRogoChannelPostLength()" in chat and "addEventListener('input',updateRogoChannelPostLength)" in chat,
    "channel post counter resets after a successful publish": "$('rogoChannelPostText').value='';updateRogoChannelPostLength()" in chat,
    "channel composer can be closed and clears transient post state": 'id="closeRogoChannel"' in chat and "$('rogoChannelComposer').hidden=true" in chat and "$('rogoChannelPostText').value='';updateRogoChannelPostLength()" in chat,
    "stale channel post responses cannot overwrite a newer selection": "if(selectedChannelId!==id)return;if(snap.empty)" in chat and chat.count("if(selectedChannelId!==id)return;") >= 3,
    "channel owners can edit their own channel details": "data.ownerUid===me.uid" in chat and "updateDoc(doc(db,'callChannels',item.id),{name:nextName,description:nextDescription,...imageUpdate,updatedAt:serverTimestamp()})" in chat and "چینل میں ترمیم" in chat,
    "channel editor validates fields and supports cancel": "nextName.length<2||nextName.length>60||nextDescription.length>300" in chat and "cancel.onclick=()=>editor.remove()" in chat,
    "creating a channel refreshes the first discovery page": "await loadRogoChannels({reset:true})" in chat,
    "channel discovery supports cursor-based pagination": "startAfter(rogoChannelCursor)" in chat and "rogoChannelCursor=snap.docs[snap.docs.length-1]" in chat,
    "channel load-more action is wired and bounded": 'id="loadMoreRogoChannels"' in chat and "snap.size===40" in chat and "limit(40)" in chat,
    "channel refresh resets pagination cursor": "loadRogoChannels({reset:true})" in chat and "rogoChannelCursor=null" in chat,
    "channel list reports how many entries have loaded": "اب تک '+rogoChannelCount+' چینلز دکھائے گئے۔'" in chat,
    "channel discovery shows the newest 40 channels": "orderBy('createdAt','desc'),limit(40)" in chat,
    "channel timelines show the newest 30 posts": "orderBy('createdAt','desc'),limit(30)" in chat,
    "channel discovery avoids one follower read per channel before user action": "حالت معلوم ہو رہی ہے" not in chat and "follow.onclick=async()=>{if(!me)return;follow.disabled=true;try{const existing=await getDoc(followRef)" in chat,
    "individual messages have accessible copy controls": "setAttribute('aria-label','پیغام کاپی کریں')" in chat,
    "channel follow control checks existing membership": "getDoc(followRef)" in chat,
    "channel follow control supports unfollow": "if(existing.exists()){await deleteDoc(followRef)" in chat and "چینل اَن فالو ہوگیا۔" in chat,
    "channel discovery includes local name and handle search": "rogoChannelSearch" in chat and "card.dataset.search" in chat,
    "channel search filters rendered results without extra reads": "cards=[...$('rogoChannelList').children]" in chat and "card.hidden=!match" in chat,
    "report minimum matches Firestore rule": "wordCount<10" in chat and "کم از کم 10 الفاظ" in chat,
    "send button remains disabled after sign-out or block during a pending send": "finally{$('send').disabled=!(room&&me&&(roomType==='group'||peer));" in chat,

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
    "unanswered calls expire and stale incoming invitations are ignored": "callRingTimer=setTimeout" in chat and "Date.now()-createdAt>45000" in chat and "clearTimeout(callRingTimer)" in chat,
    "failed outgoing call setup closes any already-created ringing invitation": "let callRef=null" in chat and "if(callRef){try{await updateDoc(callRef,{status:'ended',updatedAt:serverTimestamp()})}" in chat,
    "in-call microphone mute toggle controls the local audio track": 'id="toggleCallMic"' in chat and "track.enabled=!track.enabled" in chat and "getAudioTracks" in chat,
    "in-call camera toggle controls the local video track": 'id="toggleCallCamera"' in chat and "getVideoTracks" in chat and "Turn camera on" in chat,
    "in-call media controls reset and hide when the call ends": "stopRogoCallResources()" in chat and "$('toggleCallMic').hidden=true" in chat and "$('toggleCallCamera').hidden=true" in chat,
    "one-to-one audio and video call controls are present": 'id="startAudioCall"' in chat and 'id="startVideoCall"' in chat and 'id="endRogoCall"' in chat,
    "call controls expose accessible Urdu/English labels": 'aria-label="آڈیو کال شروع کریں"' in chat and 'data-en="Audio call"' in chat and 'aria-label="ویڈیو کال شروع کریں"' in chat and 'data-en="Video call"' in chat and 'data-en="End call"' in chat,
    "WebRTC uses secure browser media and peer connection APIs": "navigator.mediaDevices?.getUserMedia" in chat and "await createRogoPeerConnection()" in chat and "window.isSecureContext" in chat,
    "call offers and answers use Firestore signaling": "createOffer()" in chat and "createAnswer()" in chat and "applyRogoCallAnswer(id,data.answer)" in chat and "setRemoteDescription(new RTCSessionDescription(answer))" in chat and "callerCandidates" in chat and "receiverCandidates" in chat,
    "incoming calls can be accepted or rejected from the open chat": 'id="acceptIncomingCall"' in chat and 'id="rejectIncomingCall"' in chat and "data.receiverUid===me?.uid&&data.status==='ringing'" in chat,
    "call resources and media tracks are cleaned up": "function stopRogoCallResources()" in chat and "track.stop()" in chat and "callRoomUnsub()" in chat,
    "call signaling is restricted to verified chat participants": "match /calls/{callId}" in rules and "function callRoomMember()" in rules and "match /callerCandidates/{candidateId}" in rules and "match /receiverCandidates/{candidateId}" in rules,
    "call UI is hidden for group conversations": "$('rogoCallControls').hidden=true" in chat and "$('rogoCallControls').hidden=false" in chat,
    "close chat control exists": 'id="closeChatRoom"' in chat,
    "close chat stops live listener and clears active room": "if(unsub){unsub();unsub=null}room=null;peer=null;roomType='direct'" in chat,
    "service worker cache version refreshed": bool(__import__("re").search(r"const CACHE_NAME = 'rogo-shell-v[0-9]+';", worker)),
    "Call & Chat page accurately describes experimental foreground calling and offline Mesh limits": "Experimental one-to-one audio and video calling is available" in chat and "TURN relay is not configured yet" in chat and "Background incoming-call notification code is present" in chat and "Offline Mesh is not available yet" in chat and "پس منظر کال نوٹیفکیشن کا کوڈ موجود ہے" in chat and "آڈیو/ویڈیو کال اور آف لائن میش نیٹ ورک ابھی فعال نہیں" not in chat,
    "chat history audit runs in CI": "tests/callchat-pagination.test.py" in workflow,
    "channels are created only after verified account and profile": "if(!me||!callProfileReady)" in chat and "اکاؤنٹ کی تصدیق اور پروفائل مکمل کریں" in chat,
    "each channel document is keyed by the user-chosen unique handle": "doc(db,'callChannels',handle)" in chat and "channelId == request.resource.data.handle" in rules,
    "channel ownership is assigned from the authenticated account": "ownerUid:me.uid,name,handle,description" in chat and "channelData().ownerUid == uid" in storage,
    "channel discovery reads real user-created Firestore channels only": "query(collection(db,'callChannels'),orderBy('createdAt','desc'),limit(40))" in chat and "snap.forEach(item=>" in chat,
    "empty discovery invites the user to create the first channel instead of showing samples": "ابھی کوئی چینل موجود نہیں۔ پہلا چینل آپ بنائیں۔" in chat,
    "channel creation does not inject demo or seeded channel records": "setDoc(channelRef,{ownerUid:me.uid,name,handle,description" in chat and "seedChannels" not in chat and "demoChannels" not in chat,
    "Call & Chat offers opt-in FCM incoming-call notifications": 'src="callchat-device-notifications.js"' in chat and "callchatPushOn" in Path("public/callchat-device-notifications.js").read_text(encoding="utf-8"),
    "Call & Chat push tokens are saved only for the signed-in user": "doc(db,'callChatNotificationTokens',token)" in Path("public/callchat-device-notifications.js").read_text(encoding="utf-8") and "uid:user.uid" in Path("public/callchat-device-notifications.js").read_text(encoding="utf-8"),
    "incoming-call cloud trigger sends high-priority push without exposing SDP": "exports.notifyRoGoIncomingCall" in Path("functions/index.js").read_text(encoding="utf-8") and "sendEachForMulticast" in Path("functions/index.js").read_text(encoding="utf-8") and "call.offer.sdp" not in Path("functions/index.js").read_text(encoding="utf-8"),
    "call notification worker is registered and cached in offline shell": "navigator.serviceWorker.register('/firebase-messaging-sw.js',{scope:'/firebase-messaging/'})" in Path("public/callchat-device-notifications.js").read_text(encoding="utf-8") and "'/callchat-device-notifications.js'" in Path("public/sw.js").read_text(encoding="utf-8"),
}
failed = [name for name, passed in checks.items() if not passed]
for name, passed in checks.items():
    print(("PASS" if passed else "FAIL") + ": " + name)
if failed:
    raise SystemExit("RoGo Call & Chat audit failed: " + ", ".join(failed))


# Direct and group conversations can page backwards without losing the live newest-message listener.
assert 'id="loadOlderMessages"' in chat
assert "async function loadOlderMessages()" in chat
assert "orderBy('createdAt','desc'),startAfter(cursor),limit(100)" in chat
assert "olderMessageDocs=[...snap.docs.slice().reverse(),...olderMessageDocs]" in chat
assert "liveMessageDocs=s.docs;canLoadOlderMessages=s.size===100;refreshMessageWindow()" in chat
assert "liveMessageDocs=snap.docs;canLoadOlderMessages=snap.size===100;refreshMessageWindow()" in chat
assert "const olderIds=new Set(olderMessageDocs.map(item=>item.id))" in chat
assert "olderMessageDocs=[];liveMessageDocs=[];canLoadOlderMessages=false" in chat

# Push delivery revalidates call status and both block directions after claiming its lease,
# immediately before FCM, and releases only its own in-progress lease if the call is stale.
push_function = Path("functions/index.js").read_text(encoding="utf-8")
assert "region: REGION, retry: true" in push_function, "incoming-call event trigger retries transient delivery failures"
push_claim = push_function.index("if (!claimed) return;")
push_recheck = push_function.index("const [latestCall, latestCallerBlock, latestReceiverBlock]", push_claim)
push_send = push_function.index("sendEachForMulticast", push_recheck)
assert push_claim < push_recheck < push_send, "incoming-call push rechecks state after lease claim and before FCM send"
push_guard = push_function[push_recheck:push_send]
assert "latestCall.get('status') !== 'ringing'" in push_guard, "cancelled calls are not pushed after the lease is claimed"
assert "latestCallerBlock.exists || latestReceiverBlock.exists" in push_guard, "both block directions are rechecked immediately before push"
assert "snap.get('owner') === deliveryOwner" in push_guard and "tx.delete(deliveryRef)" in push_guard, "stale push releases only its own sending lease"

push_delivery = push_function[push_send:]
assert "if (sent === 0 && failed > staleCount)" in push_delivery, "all-device transient FCM failures release the lease and allow trigger retry"
assert "status: sent > 0 ? 'sent' : 'no_valid_tokens'" in push_delivery, "zero-success stale-token batches are not mislabeled as delivered"
assert "staleTokensRemoved: staleCount" in push_delivery, "push delivery result records stale token cleanup count"
assert "throw new Error('RoGo incoming-call push had no successful device delivery" in push_delivery, "all valid-device failures throw into retry cleanup"
