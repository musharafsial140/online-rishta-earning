import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const backend = readFileSync('functions/index.js', 'utf8');
const frontend = readFileSync('public/rogo-ai.js', 'utf8');
const deploy = readFileSync('.github/workflows/deploy-rogo-ai.yml', 'utf8');

const aiStart = backend.indexOf('exports.rogoAiAssistant = onCall(');
assert.notEqual(aiStart, -1, 'RoGo AI callable must exist');
const aiEnd = backend.indexOf('// Deliver a privacy-minimal incoming-call push', aiStart);
assert.notEqual(aiEnd, -1, 'AI callable must end before unrelated call notification code');
const ai = backend.slice(aiStart, aiEnd);

assert.match(ai, /secrets:\s*\[ROGO_AI_API_KEY\]/, 'AI API key must be injected as a Firebase secret');
assert.match(ai, /ROGO_AI_API_KEY\.value\(\)/, 'AI key must be read only inside the server function');
assert.doesNotMatch(frontend, /AIza[0-9A-Za-z_-]{20,}|(?:GEMINI_API_KEY|ROGO_AI_API_KEY)\\s*[:=]/, 'Frontend must never contain a provider key or assign a server secret');
assert.match(ai, /question\.length < 3 \|\| question\.length > 1500/, 'Question length must be bounded');
assert.match(ai, /count >= 15/, 'AI request rate must be limited');
assert.match(ai, /60 \* 60 \* 1000/, 'AI rate limit must use a one-hour window');
assert.match(ai, /AbortSignal\.timeout\(25000\)/, 'Provider requests must have a bounded timeout');
assert.match(ai, /catch \(error\)[\s\S]*HttpsError\('unavailable'/, 'Network failures must become safe callable errors');
assert.match(ai, /HARM_CATEGORY_HARASSMENT/);
assert.match(ai, /HARM_CATEGORY_HATE_SPEECH/);
assert.match(ai, /HARM_CATEGORY_DANGEROUS_CONTENT/);
assert.match(ai, /Never ask for passwords, OTPs, payment credentials or identity document numbers/);
assert.match(ai, /Do not claim a report was submitted/);
assert.match(frontend, /httpsCallable\(functions, 'rogoAiAssistant'/, 'Frontend must call the matching callable');
assert.match(frontend, /result\.data\.answer/, 'Frontend must render the returned answer');
assert.match(deploy, /type: boolean[\s\S]*default: false/, 'Live deployment must require explicit opt-in');
assert.match(deploy, /if: \$\{\{ inputs\.confirm_live_deploy == true \}\}/, 'Deploy job must be gated by explicit confirmation');
assert.match(deploy, /--only functions:rogoAiAssistant/, 'Deploy must target only the AI callable');
assert.doesNotMatch(deploy, /--only functions(?:\s|$)/, 'Deploy must not target all Cloud Functions');

console.log('RoGo AI safety audit passed: secret isolation, limits, timeout, safety prompts, client wiring and deployment gate.');
