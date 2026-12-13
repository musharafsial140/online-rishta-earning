# RoGo Module Security Review

Review scope: the current `feature/rishta-photo-preview` branch's Firestore rules and browser modules. This is a source review only. No emulator, automated tests, live database changes, or deployment were performed.

## Findings

### 1. Administrator authorization is a launch blocker
The current `isAdmin()` rule compares the authenticated email with a fixed address. Browser pages also contain email-based admin checks. This is a temporary gate, not a durable authorization model. Replace it with Firebase Authentication custom claims set by a trusted Admin SDK process, and enforce the claim in every privileged rule and backend endpoint.

### 2. Chat rooms accept client-selected participants
The `chatRooms` create rule checks that there are two distinct UIDs and that the caller is one of them. It does not verify that the other UID has an approved, active profile or that the room is being created through an allowed matching flow. Before public launch, decide the product rule for who may start a conversation, then enforce it in rules or a trusted backend. Add abuse controls for repeated room creation.

### 3. Chat message controls are basic
Messages are limited to 2,000 characters and cannot be edited or deleted by clients. The rules do not currently enforce a send-rate limit or a moderation/abuse workflow. Add rate limiting and reporting/blocking operations in a trusted backend where needed. Keep the existing block checks and verify them with security-rule tests before release.

### 4. User blocks are owner-controlled
A user can create a block record for another UID and delete only their own block record. This is a useful baseline. The application should ensure block actions are clearly reflected in chat and matching interfaces, and the rules should be covered for both block directions.

### 5. Profile visibility is status-based
Approved profiles are publicly readable by signed-in or unsigned clients according to the current rule. Pending profiles are visible to their owner and admin. Confirm that every approved profile field is intended for public display; private phone numbers, financial details, identity documents, and private contact data must not be added to this public document.

### 6. Referral attribution is not commission authorization
A user can create only their own referral document and cannot update/delete it. Direct inviter attribution is recorded, but this does not establish eligibility for team bonuses. Do not add financial rewards until explicit commission rules and trusted backend processing exist.

## Recommended implementation order

1. Replace email-based admin checks with custom claims and trusted server authorization.
2. Define and enforce approved-profile / matching requirements for chat-room creation.
3. Add backend abuse controls and operational reporting for chat.
4. Audit profile fields and public visibility against the privacy notice.
5. Define referral commission rules separately; do not activate rewards based on attribution alone.
6. Write and run Firestore emulator tests only after the user authorizes testing and the feature set is ready.

## Release note

This review is not a security certification. It does not mean the app is production-ready, and it does not authorize enabling payments, commissions, withdrawals, or deployment.
