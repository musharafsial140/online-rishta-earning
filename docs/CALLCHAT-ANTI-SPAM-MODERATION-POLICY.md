# RoGo Call & Chat — Anti-Spam, Invite and Moderation Policy

Status: approved product requirements; NOT implemented or production-enforced yet.

This document records the Owner's approved escalation rule and the security requirements needed before launch. A client-side timer or disabled button is not enforcement. All counters, restrictions, reports, moderation decisions and expiry times must be enforced by trusted server-side code.

## 1. Invite-link abuse

### Approved escalation
- First confirmed incident: restrict the account from creating/sending further invitations for 24 hours.
- Second confirmed incident: restrict invitations for 7 days.
- Further confirmed incidents: apply the longer account suspensions approved by the Owner (one month, then two months, then permanent suspension for repeated serious abuse).
- Notify the user of the reason, start/end time and appeal route. Record each decision and its evidence.
- A restriction should target invitation/spam capabilities where appropriate; do not disable emergency account access or erase user data.

### Counting rule and limits
- The product threshold is MORE THAN 50 distinct recipients for one invite link.
- Count unique authenticated RoGo accounts that open/redeem a link through a RoGo-controlled redirect or join flow. Do not count repeated opens by the same account as additional recipients.
- RoGo cannot reliably know how many people merely saw or received a URL after it was copied into an unrelated app. Do not claim otherwise. Link opens/redeems and successful joins must be measured separately.
- Keep a server-side event record with link ID, creator UID, recipient UID (when authenticated), timestamp and outcome. Apply rate limits to link creation and invitation sends as well.
- Exclude legitimate public-channel/group links from automatic account penalties unless abuse signals support a finding. Provide an appeal and human review for disputed cases.
- Never ban a user solely because a link was forwarded outside RoGo and the system has no reliable recipient evidence.

## 2. Report and moderation workflow

- Users can report a user, message, image/video, call, group or channel, select a reason and add optional context.
- Reasons include harassment/threats, abusive language, sexual/obscene content, spam/bulk invitations, impersonation, fraud/money solicitation, blackmail, unwanted calls, advertising and other.
- On a Call & Chat report, a trusted backend creates a case snapshot of the reported conversation between the two participants, including messages and media references that remain available and are within the disclosed retention policy.
- A report does not make every user's chats browseable. Only the specific conversation associated with a report/case becomes available to authorized moderators for that investigation.
- Before first use, clearly tell both participants that a report may make the relevant conversation and available media accessible to authorized moderation staff.
- Every case view, evidence export, status change and moderation action must create an immutable audit event with moderator UID, case ID, action and timestamp.
- Moderators see only cases assigned/authorized to them. Owner role management and access revocation must be server-controlled.
- Users can block another account independently of reporting.

## 3. Moderation outcomes

Use proportionate, evidence-based enforcement:
- close/dismiss an unsupported report;
- issue a warning;
- disable invite creation/sending for a defined period;
- temporarily restrict chat or calls;
- apply account suspension for repeat or serious violations;
- permanently suspend accounts for repeated serious abuse, subject to review and appeal.

The Owner's stated escalation schedule for repeated invite abuse is 24 hours, 7 days, one month, two months, then permanent suspension. The first two stages are invite restrictions by default; whether later stages suspend the whole account should be stated in the notice and applied consistently.

## 4. Required secure implementation

The current Call & Chat page writes messages directly to Firestore from the browser. The existing report button currently creates a basic report record; it does not create a full conversation evidence snapshot. Before enabling the policy:
1. Add trusted Cloud Functions/Cloud Run endpoints for invite creation, link redirect/redeem, counting, rate limits, report submission, evidence snapshot and moderation actions.
2. Use Firebase Auth identity on the server; do not trust client-supplied UIDs, counters, ban durations or moderator roles.
3. Use server-side custom claims or an equivalent trusted role store. The current hardcoded email check is demo-only and is not suitable for production moderation.
4. Lock Firestore rules so users cannot write their own restriction state, counters, moderation case snapshots, audit logs or moderator decisions.
5. Store media privately; case snapshots must preserve references/secure copies only when lawful and available. Do not expose public media URLs to moderators or other users.
6. Add automated tests for 50 vs 51 unique recipients, repeated opens by one account, first and second incidents, expiry, appeals, cross-user isolation, case-only moderator access, audit logs and unauthorized writes.
7. Define retention/deletion periods, privacy notice, terms, user appeals and incident-response procedures before launch.

## 5. Current implementation status

The existing Call & Chat page includes basic two-person messaging, blocking and a simple report form. It does NOT implement invitation links, server-enforced spam counters, escalating bans, moderator case snapshots, private media evidence review or audit logs. Do not advertise these controls as active until the backend, Firestore rules, tests and moderator interface are completed and reviewed.