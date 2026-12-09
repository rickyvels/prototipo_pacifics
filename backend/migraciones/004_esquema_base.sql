BEGIN IMMEDIATE;

CREATE TABLE IF NOT EXISTS console_accounts (
    email TEXT PRIMARY KEY,
    organization TEXT NOT NULL,
    role TEXT NOT NULL,
    salt BLOB NOT NULL,
    password_hash BLOB NOT NULL
);

CREATE TABLE IF NOT EXISTS console_sessions (
    token_hash BLOB PRIMARY KEY,
    email TEXT NOT NULL,
    expires INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS console_login_attempts (
    address TEXT NOT NULL,
    time INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS organization_state (
    organization TEXT PRIMARY KEY,
    data TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS console_audit (
    id INTEGER PRIMARY KEY,
    organization TEXT NOT NULL,
    actor TEXT NOT NULL,
    action TEXT NOT NULL,
    time TEXT NOT NULL
);

PRAGMA user_version = 4;
COMMIT;
