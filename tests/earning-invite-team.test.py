from pathlib import Path

page = Path("public/earning.html").read_text(encoding="utf-8")

checks = {
    "the full referral URL is visible instead of a truncated UID": 'آپ کا مکمل دعوتی لنک' in page and "$('referralLink').value=referralUrl.toString()" in page,
    "copy action copies the actual invite URL": "navigator.clipboard.writeText(fullUrl)" in page and "dataset.inviteUrl=referralUrl.toString()" in page,
    "team count is clearly labelled as direct members": "براہِ راست ٹیم ممبرز" in page,
    "7-day team growth metric is displayed": 'id="team7"' in page and "$('team7').textContent=String(recent7)" in page,
    "30-day team growth metric is displayed": 'id="team30"' in page and "$('team30').textContent=String(recent30)" in page,
    "team pagination remains bounded to 50 records": "constraints.push(limit(50))" in page and "startAfter(teamCursor)" in page,
    "no unapproved referral cash bonus is promised": "کمیشن یا بونس اس وقت تک نہیں ملے گا" in page,
    "withdrawals remain locked pending verified payout safeguards": 'id="withdraw" disabled' in page,
    "deposits remain explicitly disabled": "ڈپازٹ فی الحال بند ہے" in page,
}
failed = [name for name, passed in checks.items() if not passed]
for name, passed in checks.items():
    print(("PASS" if passed else "FAIL") + ": " + name)
if failed:
    raise SystemExit("RoGo Earning invite/team audit failed: " + ", ".join(failed))
