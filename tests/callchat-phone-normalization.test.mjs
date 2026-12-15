import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const page = readFileSync("public/callchat.html", "utf8");

test("phone normalizer uses whitespace stripping and accepts local and +92 formats", () => {
  assert.ok(page.includes(String.raw\`raw.replace(/[\s()-]/g,'')\`));
  assert.ok(page.includes(String.raw\`/^03[0-9]{9}$/\`));
  assert.ok(page.includes(String.raw\`/^\+923[0-9]{9}$/\`));
  assert.ok(page.includes(String.raw\`/^923[0-9]{9}$/\`));
});
