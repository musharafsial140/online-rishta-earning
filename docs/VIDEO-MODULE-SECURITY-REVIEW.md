# Video Module Security Review

Reviewed on 2026-12-09 against the feature/rishta-photo-preview branch.

## Observed behavior

- The public video page accepts a title, a video URL from the current allowlist (YouTube, Vimeo, Dailymotion, TikTok), and an optional caption.
- New submissions are written with the authenticated user's UID and a fixed `pending` status.
- The public feed queries only `approved` posts.
- Users can read their own submissions; approved posts are publicly readable; admins can read all posts.
- Firestore rules restrict status changes to admins and only permit the `status` and `reviewedAt` fields to change.
- Firestore rules validate title/caption lengths and require an HTTPS URL.
- The reviewed public admin pages inspected (`earning-admin.html`, `deposit-admin.html`, and `app.js`) did not contain video-post moderation logic. A dedicated video moderation interface was not located in these inspected files.

## Risks and gaps

1. The host allowlist reduces arbitrary external links, but does not establish that a link is safe, playable, or appropriate. Reviewers must still inspect submissions.
2. The current page opens the submitted URL in a new tab. It does not embed or validate the media.
3. A dedicated admin review queue/interface was not found in the inspected files. Firestore authorization prevents non-admin status changes, but an operational review workflow still needs to be confirmed.
4. No rate limit or abuse throttling is implemented in the client flow shown. Firestore rules alone do not provide a robust per-user submission rate limit.
5. The page does not show a moderation reason when a post is rejected; the current rule schema only permits status and reviewedAt updates.

## Recommended next steps

1. Revisit the permitted-host list as product needs change, and validate URLs server-side before publishing.
2. Add or identify a dedicated admin moderation queue with approve/reject actions, reviewer identity, timestamp, and rejection reason.
3. Add trusted backend rate limits and abuse monitoring.
4. Add real-time user/admin support chat and an auditable escalation workflow; the current report UI is not live chat.
5. Define a secure AI triage service on a trusted backend before connecting any AI API key.
6. Do not run tests until the user authorizes testing after feature work is complete. Do not merge or deploy without explicit approval.

This is a source-code review, not a security certification or production-readiness approval. Real-money features are unrelated and must remain subject to their separate security controls.
