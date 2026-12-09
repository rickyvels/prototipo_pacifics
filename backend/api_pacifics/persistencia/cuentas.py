"""Accounts and expiring sessions for the local PACIFICS console."""

import hashlib
import hmac
import secrets
import time
from pathlib import Path

from ..dominio.cuentas import Account, LOGIN_ATTEMPTS, LOGIN_WINDOW, SESSION_SECONDS
from .sqlite import conexion


PASSWORD_ITERATIONS = 600_000


def password_hash(password, salt):
    return hashlib.pbkdf2_hmac("sha256", password.encode(), salt, PASSWORD_ITERATIONS)


def token_hash(token):
    return hashlib.sha256(token.encode()).digest()


class Accounts:
    def __init__(self, path: Path) -> None:
        self.path = path

    def create(self, email, organization, role, password):
        if not 12 <= len(password) <= 128:
            raise ValueError("Usa una contraseña de 12 a 128 caracteres.")
        salt = secrets.token_bytes(16)
        with conexion(self.path) as db:
            db.execute(
                "INSERT INTO console_accounts VALUES (?, ?, ?, ?, ?)",
                (email.strip().lower(), organization, role, salt, password_hash(password, salt)),
            )

    def sign_in(self, email: str, password: str, address: str, previous_token: str | None = None):
        now = int(time.time())
        with conexion(self.path) as db:
            db.execute("BEGIN IMMEDIATE")
            db.execute("DELETE FROM console_login_attempts WHERE time <= ?", (now - LOGIN_WINDOW,))
            count = db.execute(
                "SELECT count(*) FROM console_login_attempts WHERE address = ?", (address,)
            ).fetchone()[0]
            if count >= LOGIN_ATTEMPTS:
                return "limited", None
            attempt = db.execute(
                "INSERT INTO console_login_attempts VALUES (?, ?)", (address, now)
            ).lastrowid
            row = db.execute(
                "SELECT salt, password_hash FROM console_accounts WHERE email = ?", (email,)
            ).fetchone()
        salt, expected = row or (bytes(16), bytes(32))
        if not hmac.compare_digest(password_hash(password, salt), expected) or row is None:
            return "invalid", None
        token = secrets.token_urlsafe(32)
        with conexion(self.path) as db:
            db.execute(
                "DELETE FROM console_login_attempts WHERE rowid = ? AND address = ? AND time = ?",
                (attempt, address, now),
            )
            db.execute("DELETE FROM console_sessions WHERE expires <= ?", (now,))
            if previous_token:
                db.execute("DELETE FROM console_sessions WHERE token_hash = ?", (token_hash(previous_token),))
            db.execute(
                "INSERT INTO console_sessions VALUES (?, ?, ?)",
                (token_hash(token), email, now + SESSION_SECONDS),
            )
        return "ok", token

    def session(self, token: str | None) -> Account | None:
        if not token:
            return None
        with conexion(self.path, solo_lectura=True) as db:
            row = db.execute("""
                SELECT a.email, a.organization, a.role
                FROM console_sessions s JOIN console_accounts a ON a.email = s.email
                WHERE s.token_hash = ? AND s.expires > ?
            """, (token_hash(token), int(time.time()))).fetchone()
        return Account(*row) if row else None

    def sign_out(self, token: str | None) -> None:
        if token:
            with conexion(self.path) as db:
                db.execute("DELETE FROM console_sessions WHERE token_hash = ?", (token_hash(token),))
