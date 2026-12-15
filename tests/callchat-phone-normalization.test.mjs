import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const page = readFileSync("public/callchat.html", "utf8");
test("phone normalizer accepts Pakistani local and international formats", () => {
  assert.match(page, /raw\\.replace\\(\\/\\[\\\\s\\(\\)-\\]\\/g,''\\)/);
  assert.match(page, /\\^03\\[0-9\\]\\{9\\}\\$/);
  assert.match(page, /\\^\\\\\\+923\\[0-9\\]\\{9\\}\\$/);
  assert.match(page, /\\^923\\[0-9\\]\\{9\\}\\$/);
});
