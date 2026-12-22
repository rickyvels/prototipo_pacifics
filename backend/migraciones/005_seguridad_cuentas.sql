-- Segundo factor, códigos de recuperación, gestión de usuarios y registro de seguridad.
BEGIN IMMEDIATE;

ALTER TABLE console_accounts ADD COLUMN active INTEGER NOT NULL DEFAULT 1;
ALTER TABLE console_accounts ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0;
ALTER TABLE console_accounts ADD COLUMN totp_secret TEXT;
ALTER TABLE console_accounts ADD COLUMN totp_pending TEXT;
ALTER TABLE console_accounts ADD COLUMN totp_last_step INTEGER NOT NULL DEFAULT 0;
ALTER TABLE console_accounts ADD COLUMN last_login_at TEXT;

CREATE TABLE IF NOT EXISTS console_recovery_codes (
    email TEXT NOT NULL,
    code_hash BLOB NOT NULL,
    used_at TEXT,
    PRIMARY KEY (email, code_hash)
);

CREATE TABLE IF NOT EXISTS console_factor_attempts (
    email TEXT NOT NULL,
    time INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS console_security_log (
    id INTEGER PRIMARY KEY,
    organization TEXT NOT NULL,
    actor TEXT NOT NULL,
    event TEXT NOT NULL,
    detail TEXT NOT NULL,
    time TEXT NOT NULL
);

PRAGMA user_version = 5;
COMMIT;
