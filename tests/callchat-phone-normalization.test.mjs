import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync("public/callchat.html", "utf8");

test("phone normalizer strips separators and accepts Pakistani local and international formats", () => {
  assert.ok(page.includes("raw.replace(/[\\\\s()-]/g,'')"));
  assert.ok(page.includes("/^03[0-9]{9}$/"));
  assert.ok(page.includes("/^\\\\+923[0-9]{9}$/"));
  assert.ok(page.includes("/^923[0-9]{9}$/"));
});
