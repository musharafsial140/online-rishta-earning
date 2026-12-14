CREATE TABLE IF NOT EXISTS otp_codes (
  id TEXT PRIMARY KEY,
  phone_hash TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  used INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_otp_phone_created ON otp_codes(phone_hash, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_otp_ip_created ON otp_codes(ip_hash, created_at DESC);
CREATE TABLE IF NOT EXISTS verified_phones (
  proof_hash TEXT PRIMARY KEY,
  phone_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  consumed INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_verified_phone_expiry ON verified_phones(phone_hash, expires_at);
\nCREATE TABLE IF NOT EXISTS otp_request_log (
  id TEXT PRIMARY KEY,
  phone_hash TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_request_phone_time ON otp_request_log(phone_hash, created_at);
CREATE INDEX IF NOT EXISTS idx_request_ip_time ON otp_request_log(ip_hash, created_at);
