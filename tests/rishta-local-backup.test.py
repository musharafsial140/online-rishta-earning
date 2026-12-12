from pathlib import Path

source = (Path("public") / "rishta-local-backup.js").read_text(encoding="utf-8")

# Device storage is keyed by the authenticated owner, not a shared/global profile key.
assert "const DB_NAME = 'rogo-rishta-local'" in source
assert "keyPath: 'uid'" in source
assert "uid: ownerUid" in source
assert "window.addEventListener('rogo:auth-changed'" in source
assert "uid = event.detail?.uid || null" in source

# Export format is versioned and restore is bound to the same account.
assert "format: 'rogo-rishta-profile-backup'" in source
assert "version: 1" in source
assert "payload?.uid !== uid" in source
assert "file.size > 1024 * 1024" in source
assert "!payload.profile" in source and "typeof payload.profile" in source

# Only the explicit allowlist of profile form fields can be cached/exported.
allowlist = source.split("const FIELD_IDS = [", 1)[1].split("];", 1)[0]
for field in ["name", "gender", "age", "country", "province", "district", "city", "adda", "chak", "education", "profession", "about"]:
    assert f"'{field}'" in allowlist, f"Expected user-editable profile field is missing: {field}"
assert "function pickFields(source)" in source
assert "Object.prototype.hasOwnProperty.call(source, id)" in source

# Restoring only fills the editable form and local database; it does not submit to Firestore.
restore = source.split("async function restoreBackup(file)", 1)[1].split("async function clearLocal()", 1)[0]
assert "applyForm(payload.profile)" in restore
assert "await writeLocal(uid, readForm())" in restore
assert "Submit" in restore
for forbidden in ["setDoc(", "updateDoc(", "addDoc(", "fetch("]:
    assert forbidden not in restore, f"Restore must never upload automatically: {forbidden}"

# Clearing the local copy is explicit and must not delete the server profile.
clear = source.split("async function clearLocal()", 1)[1].split("document.addEventListener('input'", 1)[0]
assert "window.confirm(prompt)" in clear
assert "objectStore(STORE).delete(uid)" in clear
assert "deleteDoc(" not in clear and "deleteObject(" not in clear

print("RoGo Rishta local backup audit passed: account scoping, allowlisted fields, same-user restore, and local-only deletion.")
