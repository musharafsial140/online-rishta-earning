# RoGo Security Review — 2026-12-09

## Scope and limitations

This is a source-level review of the current `feature/rishta-photo-preview` branch and its Firestore/Storage rules. It is not a penetration test, independent audit, or production-readiness certification. No production deployment was performed.

## Findings

### Release blockers

1. **Administrator identity is based on a fixed email address.**
   - Both `firestore.rules` and `storage.rules` currently treat a signed-in account with the configured email as an administrator.
   - Email-based checks are not a durable role system and do not provide per-role moderation permissions or a safe role-revocation workflow.
   - Before launch, migrate to Firebase Authentication custom claims or another trusted server-controlled role source. Keep a documented, tested break-glass recovery process and verify token refresh/revocation behavior.
   - Do not simply remove the current email check before the trusted role assignment and recovery process is deployed; that could lock out the legitimate administrator.

2. **Real-money earning, wallet and withdrawal features are not production-ready.**
   - The README explicitly says payments, payouts, wallet and KYC are not implemented.
   - The withdrawal create rule is intentionally disabled. Do not enable it by changing the client-side rule alone.
   - Deposits submitted by a client are claims for manual review, not proof of payment settlement. A transaction-key claim can prevent reuse of the same app-level key but cannot verify a JazzCash, Easypaisa or bank transfer with the provider.
   - Before any real-money launch, implement trusted provider verification/manual reconciliation, server-side ledger entries, idempotency, balance invariants, audit logs, fraud controls, and documented refund/dispute handling.

3. **Chat moderation and evidence workflow is incomplete.**
   - Current chat rules protect room/message reads to approved participants and deny access when either direction has a block record.
   - The documented report-based case snapshots, role-restricted moderator access, immutable moderation audit trail, retention controls and appeals are specifications, not implemented backend enforcement.
   - Do not advertise message review, guaranteed evidence preservation, or full moderation enforcement until those services exist and are tested.

### Important hardening before public scale

4. **Referral attribution is client-created.**
   - The current referral rule checks that the authenticated user owns the referral document and that the inviter differs from the new user.
   - It does not establish that the inviter actually issued a valid tracked invite or that the join came through a RoGo-controlled invite flow. Do not calculate commissions or payouts from this record alone.

5. **Earning task submissions are not a payout ledger.**
   - Rules validate task submission shape and active task details, but approval of a submission is not itself proof of a funded reward or an audited wallet credit.
   - Reward settlement must be performed by trusted backend code with idempotent transaction handling and audit records.

6. **Storage uploads need operational controls.**
   - The current promotion upload rule limits each object to 20 MB and checks broad content-type categories, but a client-provided content type is not a malware scan or proof of file safety.
   - Add server-side validation/scanning, quotas, lifecycle/retention rules, abuse reporting and monitoring before allowing public distribution of uploaded media.

## Existing protections observed

- Pending profiles are intended to remain private from other users until approved.
- Profile ownership and immutable review fields are checked by rules.
- Chat room access requires two approved profiles; messages are limited to text and participants.
- A block in either direction denies further room/message reads.
- Report records are private to their owner and admin; users cannot update review status.
- Withdrawal creation is disabled in the current rules.

## Required next implementation sequence

1. Replace fixed-email administrator checks with trusted custom claims and least-privilege roles, with a safe migration/recovery plan.
2. Implement trusted backend endpoints for chat-room eligibility, rate limits, report case creation, evidence snapshots, moderator actions and append-only audit records.
3. Implement invite redirect/redeem tracking and abuse escalation on the server; count only authenticated distinct recipients observed by RoGo.
4. Build a server-authoritative earning ledger and provider-verified/manual-reconciled payment workflow before any deposits, credits or withdrawals are enabled.
5. Add storage scanning/quotas/retention and privacy notices, user-facing reporting, appeals and operational monitoring.
6. Run the Firestore Emulator suite and CI on the final head commit, then perform browser/device testing and an independent security review.

## Verification status

- The current Draft PR head was inspected on 2026-12-09.
- No GitHub Actions workflow run was returned for the inspected head commit at review time.
- Therefore, the latest changes are **not CI-verified**.
- This document records findings and release gates; it does not claim that the listed future controls have been implemented.
- No merge or production deployment was performed.
