from pathlib import Path

deposit = Path("public/deposit.html").read_text(encoding="utf-8")
earning = Path("public/earning.html").read_text(encoding="utf-8")
rules = Path("firestore.rules").read_text(encoding="utf-8")
checklist = Path("docs/SECURITY-LAUNCH-CHECKLIST.md").read_text(encoding="utf-8")

assert '<button id="send" disabled>Deposit عارضی طور پر بند ہے</button>' in deposit
assert "RoGo کے تصدیق شدہ ادائیگی اکاؤنٹس" in deposit
assert "ڈپازٹ فی الحال بند ہے" in earning
assert "match /depositTransactionClaims/{txnKey}" in rules
assert "match /depositRequests/{depositId}" in rules
claim = rules.split("match /depositTransactionClaims/{txnKey}", 1)[1].split("match /depositRequests/{depositId}", 1)[0]
request = rules.split("match /depositRequests/{depositId}", 1)[1].split("match /callProfiles/{uid}", 1)[0]
assert "allow create: if false;" in claim
assert "allow create: if false;" in request
assert "Deposit request creation is disabled" in checklist
assert "tests/deposit-safety.test.py" in Path(".github/workflows/rogo-checks.yml").read_text(encoding="utf-8")
print("RoGo deposit safety audit passed: UI disabled, Firestore client creation denied, and launch limitations disclosed.")
