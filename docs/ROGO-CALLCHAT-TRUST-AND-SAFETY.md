# RoGo Call & Chat — Trust, Safety, Invites, Reports, and Channels

**Status: product specification only.** This document records the intended behavior. It is not evidence that the controls, moderation backend, channel monetization, or chat-evidence workflow are implemented. Do not advertise these controls as live until server-side enforcement and tests are complete.

## 1. Privacy promise and moderation access

- Ordinary private conversations are readable only by their two participants.
- The owner and moderators must not have a general-purpose chat browser or an unrestricted backdoor.
- When a participant submits a report against the other participant, create a case tied to the exact conversation and report.
- The case may expose the complete retained conversation between those two participants, plus media that is still stored and available, to specifically authorized moderation staff for that case.
- A report does not recreate deleted, expired, or never-uploaded media. The UI must say “available retained messages/media”, not promise recovery of everything ever sent.
- Before a user starts using chat, show a clear privacy notice explaining that reporting can make the relevant conversation and available attachments reviewable by authorized moderators.
- Record an immutable audit event for every evidence view/export: staff UID, case ID, action, timestamp, and reason. Restrict access by role and least privilege.
- Evidence access, retention, deletion, appeals, and disclosure must be covered by the published privacy notice and applicable law. No silent, universal admin access.

## 2. Invite-link abuse policy

The proposed RoGo threshold is a product rule, not a WhatsApp rule:

1. If a user distributes an invite link to more than 50 distinct recipients in a defined rolling period, automatically restrict further invite-link sharing for 24 hours and notify the user.
2. A second detected incident suspends invite sharing and places the account in a review state. Do not make the account permanently banned from a raw counter alone.
3. Count distinct recipients/events on RoGo-controlled invite flows where technically observable. RoGo cannot reliably count every person who receives a copied link in an external app. Do not claim that forwarding outside RoGo is fully measurable.
4. Distinguish legitimate sharing from spam: consider recipient complaints, repeated unsolicited messages, account age, velocity, duplicate content, and abuse signals. A high number alone is not proof of malicious intent.
5. Provide an appeal path and a reason/expiry notice. Protect against false reports and coordinated reporting.

The 50-recipient threshold must be configurable on the trusted backend, with a documented time window, deduplication rules, and tests. Never enforce it only in browser JavaScript.

## 3. Progressive enforcement

For repeated, substantiated violations, the intended ladder is:

- First invite-abuse incident: 24-hour invite-sharing restriction.
- Second incident: account restricted and sent for owner/moderator review.
- Further confirmed violation: 1-month account suspension.
- Next confirmed violation: 2-month account suspension.
- Continued serious/repeated abuse: permanent account ban.

For severe threats, exploitation, fraud, blackmail, or illegal content, moderators may apply an urgent protective restriction while reviewing the case. Record the reason, evidence reference, decision-maker, duration, and appeal status. Do not auto-escalate to permanent ban solely because a report was submitted.

## 4. Report categories and actions

Allow users to report a profile, message, image/video, call, channel, or invite link. Categories:
- Harassment, threats, insults, hate/abuse
- Sexual/obscene content or unwanted images/videos
- Spam, repeated unwanted messages, bulk invitations, advertising
- Fake account, impersonation, fraud, money solicitation, blackmail
- Inappropriate calls
- Other (with a bounded explanation)

Offer Block and Report separately. Blocking should immediately stop the reporter from receiving further direct messages/calls from that account, subject to clearly disclosed product behavior.

Moderation case fields should include reporter, reported account, content/conversation reference, category, timestamp, status, evidence snapshot reference, prior substantiated cases, reviewer, decision, expiry, and appeal. Keep sensitive evidence out of public profile documents.

## 5. Channels

- Authenticated eligible users may create a channel with a name, description, avatar, and public/private visibility settings.
- Channel owners can publish text, images, and videos, manage posts, and remove followers where appropriate.
- Followers can follow/unfollow, mute, report, and block.
- Apply content rules and report/moderation actions to channel posts and channel owners.
- Use pagination, media size limits, rate limits, and backend moderation controls. Do not make uploaded media publicly readable by guessing a storage URL.

## 6. Channel monetization — future, not active

Possible later models:
- Paid subscriptions/memberships
- Clearly labelled sponsored posts
- Revenue share from ads only if an approved ad provider and eligible inventory exist

No earnings guarantee. Do not show a monetization balance until verified server-side revenue has been received and reconciled. Publish eligibility, fees, payout minimums, refunds, tax treatment, and payment timelines before accepting payment. Never fund payouts to earlier users from later users' deposits.

## 7. Required trusted-backend architecture

The current Call & Chat page is a browser Firebase client and is not sufficient to enforce this policy securely. Before production:
- Move invite counting, rate limits, sanction decisions, report-case creation, evidence snapshotting, moderator authorization, audit logging, and channel monetization accounting to trusted Cloud Functions/Cloud Run or another authenticated backend.
- Use Firebase Auth custom claims or an equivalent server-verified role system; do not rely on a hardcoded email check in client code as the production moderator boundary.
- Firestore rules must deny clients direct access to moderation evidence and audit logs. Only a trusted backend should write enforcement decisions and evidence snapshots.
- Store media privately with per-case authorization and expiring access where appropriate.
- Use server timestamps, idempotency, transaction-safe counters, abuse-resistant deduplication, and explicit retention rules.
- Add automated Firestore Rules and backend tests for participant-only chat access, report creation, unauthorized evidence denial, authorized case review, audit logging, sanctions, appeals, and channel ownership.

## 8. Release gate

Do not enable this as a live safety promise until:
- Backend enforcement exists and has tests.
- Rules deny unauthorized chat/evidence access.
- Privacy notice and Terms disclose report-based review.
- Moderator roles, audit logs, retention, and appeal process are operational.
- Android/web UI communicates restrictions and appeal outcomes accurately.
- Abuse tests cover false positives, invite-link forwarding limits, duplicate recipients, and coordinated false reports.
