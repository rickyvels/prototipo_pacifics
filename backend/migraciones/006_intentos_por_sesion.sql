-- Códigos y contraseñas incorrectos de cada sesión abierta.
BEGIN IMMEDIATE;

ALTER TABLE console_sessions ADD COLUMN failed_checks INTEGER NOT NULL DEFAULT 0;

PRAGMA user_version = 6;
COMMIT;
