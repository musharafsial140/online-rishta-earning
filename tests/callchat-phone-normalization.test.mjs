import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const page = readFileSync("public/callchat.html", "utf8");
const start = page.indexOf("function normalizePkPhone(raw)");
const end = page.indexOf("function startOtpTimer", start);
assert.notEqual(start, -1, "normalizer function must exist");
assert.notEqual(end, -1, "normalizer function must end before timer function");
const source = page.slice(start, end).trim();
const normalizePkPhone = vm.runInNewContext("(" + source + ")");

test("normalizer accepts Pakistani local and international formats", () => {
  assert.equal(normalizePkPhone("03416994240"), "+923416994240");
  assert.equal(normalizePkPhone("+923416994240"), "+923416994240");
  assert.equal(normalizePkPhone("923416994240"), "+923416994240");
  assert.equal(normalizePkPhone("03 416-994240"), "+923416994240");
});

test("normalizer rejects invalid Pakistani numbers", () => {
  assert.throws(() => normalizePkPhone("12345"), /درست پاکستانی نمبر/);
  assert.throws(() => normalizePkPhone("04416994240"), /درست پاکستانی نمبر/);
});
