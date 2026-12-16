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

## Implementation status

- All-in-One report: a small client-side profanity guard is being added as an immediate first layer.
- Prayer selector currently changes the selected school only; the full school-specific prayer guide and AI Q&A are not yet connected.
- Help Centre currently contains static safety guidance; an actual AI chat and secure server endpoint are still required.
- A real AI feature is not complete until a protected server endpoint, provider configuration, moderation pipeline, source-grounded Islamic response policy, privacy controls, and end-to-end tests are implemented.
