import test from "node:test";
import assert from "node:assert/strict";
import { normalizePakistanPhone, randomOtp } from "./src/index.js";

test("normalizes Pakistani mobile numbers while accepting leading zero", () => {
  assert.equal(normalizePakistanPhone("03416994240"), "+923416994240");
  assert.equal(normalizePakistanPhone("+923416994240"), "+923416994240");
  assert.equal(normalizePakistanPhone("923416994240"), "+923416994240");
});

test("rejects invalid and non-mobile Pakistani numbers", () => {
  for (const value of ["", "0312345678", "02112345678", "+12025550123", "0341699424x"]) {
    assert.equal(normalizePakistanPhone(value), null);
  }
});

test("generates six digit OTP strings including leading zeroes", () => {
  for (let i = 0; i < 500; i++) {
    const code = randomOtp();
    assert.match(code, /^\\d{6}$/);
  }
});
