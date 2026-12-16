# RoGo AI assistance, moderation, and Islamic guidance

## Product requirement

AI assistance is required in every RoGo help and report flow, and in the Date & Prayer / Islamic guidance area. The same shared AI service may be used, but each app must pass its own app identifier and permissions so reports and private data never cross app boundaries.

## Required user experiences

- Every report form: an AI helper can help the user describe the issue clearly before submission. The report is still a report, not automatically an AI-generated verdict.
- Every Help Centre: an AI assistant can answer ordinary help questions and guide the user to relevant instructions.
- Prayer / Islamic guidance: a dedicated Urdu-first question-and-answer assistant for worship, cleanliness, fasting, family and everyday Islamic questions. It must identify when an answer depends on the selected school of jurisprudence (Ahl-e-Hadith, Ithna Ashari Shia, Sunni Barelvi, Deobandi), distinguish consensus from differences, cite trusted sources, and say when it cannot confidently answer. It must not invent Quran or Hadith references or present itself as a Mufti.
- The user may ask sensitive questions respectfully, including questions about breastfeeding, family, menstruation, purity, and worship. The assistant should answer neutrally and without shaming.
- Emergency medical, police, or immediate-danger cases must direct the user to real emergency services; AI must not delay urgent action.

## Clean-language and moderation policy

1. Run moderation before a message is displayed, stored, sent, or passed to AI.
2. Block profanity, sexual harassment, threats, slurs, and abusive content in the sacred prayer area. Do not forward blocked text to AI or store it as a public message.
3. Clear/reject the offending draft immediately and show a respectful correction, e.g. “یہ پاکیزہ اور بااحترام جگہ ہے۔ براہِ کرم یہی بات شائستہ الفاظ میں لکھیں۔ اگلی بار مناسب الفاظ استعمال کریں۔”
4. Do not punish legitimate questions about health, sexuality, family, or religious rulings merely because the topic is sensitive; moderate abusive wording, not the subject.
5. Repeat or severe abuse can be rate-limited and queued for authorized moderation. Preserve an auditable moderation event without retaining the offensive text unnecessarily.
6. Moderation must be server-side and authoritative. Browser-side filtering is only an immediate UX layer and can be bypassed.
7. Admin dashboards must show only reports belonging to the admin's authorized app; the owner may see cross-app summaries according to the existing role model.

## Privacy and safety

- Never send passwords, OTPs, identity documents, or payment secrets to the AI provider.
- Minimize personal data sent to AI; redact phone numbers, email addresses, and IDs where possible.
- Keep AI provider credentials on a trusted server, never in browser JavaScript.
- Require authentication/authorization and rate limits for server AI endpoints.
- Log moderation decisions and AI usage metadata, not full private conversations by default; define retention and deletion controls before launch.

## Implementation status — 16 December 2026

- Added a Firebase callable AI endpoint in `functions/index.js` using a server-only `ROGO_AI_API_KEY` secret, regional deployment in `asia-south1`, bounded input/output, and a per-IP / per-account hourly request limit.
- Added an Urdu-first AI question form to Date & Prayer Times and the Help Centre, plus optional AI report-writing suggestions on All-in-One, Rishta, Earning, and Video report-description fields.
- The AI does not automatically submit reports. Users review and copy any suggested wording themselves.
- Added a server-side first-pass blocked-word check for a small list of abusive terms before provider submission. This is not comprehensive moderation and needs expanded language coverage and abuse testing before public release.
- The prayer selector now changes the Aladhan calculation method/school parameters: Karachi/Hanafi for Barelvi and Deobandi, Shafi Asr setting for Ahl-e-Hadith, and the Shia Ithna-Ashari method for Shia. Local mosque announcements can differ; users should verify locally.
- Added a short general prayer sequence explainer. It is not a complete school-specific fiqh manual and does not replace a qualified scholar.
- **Activation is still blocked:** the Firebase secret `ROGO_AI_API_KEY` has not been configured, the callable function has not been deployed, and no end-to-end live AI test has been run. Firebase Functions deployment also requires the project to have the necessary billing plan enabled. Do not describe AI as live until these gates are completed.
- The AI prompt explicitly avoids fabricated Quran/Hadith citations and fatwas, treats sensitive questions respectfully, and directs urgent medical/police cases to real emergency services. The assistant's generated answer still requires human/source verification for religious rulings.
- Do not log full user questions or AI answers by default. Configure retention, provider terms, App Check/abuse controls, and privacy review before public release.
