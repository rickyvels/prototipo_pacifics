"""Cuentas, sesiones con caducidad, segundo factor y registro de seguridad de la consola."""

import hashlib
import hmac
import secrets
import sqlite3
import time
from datetime import datetime, timezone
from pathlib import Path

from ..dominio import segundo_factor
from ..dominio.cuentas import (
    FACTOR_ATTEMPTS, FACTOR_WINDOW, LOGIN_ATTEMPTS, LOGIN_WINDOW, SESSION_SECONDS,
    Account, CuentaEnConflicto, CuentaInvalida, CuentaNoAutorizada, CuentaNoEncontrada,
    normalizar_email, validar_contrasena, validar_rol,
)
from .sqlite import conexion


PASSWORD_ITERATIONS = 600_000
SECURITY_LOG_LIMIT = 200


def password_hash(password, salt):
    return hashlib.pbkdf2_hmac("sha256", password.encode(), salt, PASSWORD_ITERATIONS)


def token_hash(token):
    return hashlib.sha256(token.encode()).digest()


def ahora_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds")


def temporary_password() -> str:
    return secrets.token_urlsafe(12)


def record(db: sqlite3.Connection, organization: str, actor: str, event: str, detail: str) -> None:
    db.execute(
        "INSERT INTO console_security_log (organization, actor, event, detail, time) VALUES (?, ?, ?, ?, ?)",
        (organization, actor, event, detail, ahora_iso()),
    )


class Accounts:
    def __init__(self, path: Path) -> None:
        self.path = path

    # --- Alta e inicio de sesión -------------------------------------------------------------

    def create(self, email, organization, role, password):
        validar_contrasena(password)
        validar_rol(role)
        salt = secrets.token_bytes(16)
        with conexion(self.path) as db:
            db.execute(
                "INSERT INTO console_accounts (email, organization, role, salt, password_hash) VALUES (?, ?, ?, ?, ?)",
                (email.strip().lower(), organization, role, salt, password_hash(password, salt)),
            )

    def sign_in(self, email: str, password: str, address: str, previous_token: str | None = None,
                second_factor: str = ""):
        """Devuelve (resultado, token). Resultados: ok, invalid, limited, second-factor,
        invalid-code y factor-limited."""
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
                "SELECT salt, password_hash, totp_secret, active, organization FROM console_accounts WHERE email = ?",
                (email,),
            ).fetchone()
        salt, expected = (row[0], row[1]) if row else (bytes(16), bytes(32))
        if not hmac.compare_digest(password_hash(password, salt), expected) or row is None or not row[3]:
            return "invalid", None
        if row[2]:
            if not second_factor.strip():
                return "second-factor", None
            result = self._check_second_factor(email, row[4], second_factor, now)
            if result != "ok":
                return result, None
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
            db.execute("UPDATE console_accounts SET last_login_at = ? WHERE email = ?", (ahora_iso(), email))
            record(db, row[4], email, "LOGIN", "Inicio de sesión" + (" con segundo factor" if row[2] else ""))
        return "ok", token

    def _check_second_factor(self, email: str, organization: str, entrada: str, now: int) -> str:
        with conexion(self.path) as db:
            db.execute("BEGIN IMMEDIATE")
            db.execute("DELETE FROM console_factor_attempts WHERE time <= ?", (now - FACTOR_WINDOW,))
            failures = db.execute(
                "SELECT count(*) FROM console_factor_attempts WHERE email = ?", (email,)
            ).fetchone()[0]
            if failures >= FACTOR_ATTEMPTS:
                return "factor-limited"
            if self._consume_factor(db, email, organization, entrada, now):
                db.execute("DELETE FROM console_factor_attempts WHERE email = ?", (email,))
                return "ok"
            db.execute("INSERT INTO console_factor_attempts VALUES (?, ?)", (email, now))
            if failures + 1 == FACTOR_ATTEMPTS:
                record(db, organization, email, "SECOND_FACTOR_LOCKED",
                       "Demasiados códigos incorrectos; segundo factor bloqueado 15 minutos")
            return "invalid-code"

    @staticmethod
    def _consume_factor(db: sqlite3.Connection, email: str, organization: str, entrada: str,
                        now: float | None = None) -> bool:
        """Acepta un código temporal no usado o un código de recuperación (que se gasta)."""
        secret, last_step = db.execute(
            "SELECT totp_secret, totp_last_step FROM console_accounts WHERE email = ?", (email,)
        ).fetchone()
        if not secret:
            return False
        step = segundo_factor.verificar(secret, entrada, last_step, now)
        if step is not None:
            updated = db.execute(
                "UPDATE console_accounts SET totp_last_step = ? WHERE email = ? AND totp_last_step < ?",
                (step, email, step),
            ).rowcount
            return updated == 1
        recovery = segundo_factor.normalizar_recuperacion(entrada)
        if recovery is None:
            return False
        used = db.execute("""
            UPDATE console_recovery_codes SET used_at = ?
            WHERE email = ? AND code_hash = ? AND used_at IS NULL
        """, (ahora_iso(), email, segundo_factor.resumen_recuperacion(recovery))).rowcount
        if used:
            left = db.execute(
                "SELECT count(*) FROM console_recovery_codes WHERE email = ? AND used_at IS NULL", (email,)
            ).fetchone()[0]
            record(db, organization, email, "RECOVERY_CODE_USED", f"Código de recuperación usado · quedan {left}")
        return bool(used)

    def session(self, token: str | None) -> Account | None:
        if not token:
            return None
        with conexion(self.path, solo_lectura=True) as db:
            row = db.execute("""
                SELECT a.email, a.organization, a.role, a.must_change_password, a.totp_secret IS NOT NULL
                FROM console_sessions s JOIN console_accounts a ON a.email = s.email
                WHERE s.token_hash = ? AND s.expires > ? AND a.active = 1
            """, (token_hash(token), int(time.time()))).fetchone()
        return Account(row[0], row[1], row[2], bool(row[3]), bool(row[4])) if row else None

    def sign_out(self, token: str | None) -> None:
        if token:
            with conexion(self.path) as db:
                db.execute("DELETE FROM console_sessions WHERE token_hash = ?", (token_hash(token),))

    # --- Mi seguridad -------------------------------------------------------------------------

    def _check_password(self, db: sqlite3.Connection, email: str, password: str) -> None:
        salt, expected = db.execute(
            "SELECT salt, password_hash FROM console_accounts WHERE email = ?", (email,)
        ).fetchone()
        if not hmac.compare_digest(password_hash(password, salt), expected):
            raise CuentaInvalida("La contraseña actual no es correcta.")

    def profile(self, account: Account) -> dict:
        with conexion(self.path, solo_lectura=True) as db:
            last_login, pending = db.execute(
                "SELECT last_login_at, totp_pending IS NOT NULL FROM console_accounts WHERE email = ?",
                (account.email,),
            ).fetchone()
            left = db.execute(
                "SELECT count(*) FROM console_recovery_codes WHERE email = ? AND used_at IS NULL", (account.email,)
            ).fetchone()[0]
            sessions = db.execute(
                "SELECT count(*) FROM console_sessions WHERE email = ? AND expires > ?",
                (account.email, int(time.time())),
            ).fetchone()[0]
        return {
            "email": account.email,
            "organization": account.organization,
            "role": account.role,
            "mustChangePassword": account.must_change_password,
            "twoFactor": account.two_factor,
            "twoFactorPending": bool(pending) and not account.two_factor,
            "recoveryCodesLeft": left if account.two_factor else 0,
            "activeSessions": sessions,
            "lastLogin": last_login,
        }

    def change_password(self, account: Account, current: str, new: str, keep_token: str | None) -> None:
        validar_contrasena(new)
        if hmac.compare_digest(current.encode(), new.encode()):
            raise CuentaInvalida("La nueva contraseña debe ser distinta de la actual.")
        salt = secrets.token_bytes(16)
        with conexion(self.path) as db:
            db.execute("BEGIN IMMEDIATE")
            self._check_password(db, account.email, current)
            db.execute(
                "UPDATE console_accounts SET salt = ?, password_hash = ?, must_change_password = 0 WHERE email = ?",
                (salt, password_hash(new, salt), account.email),
            )
            db.execute(
                "DELETE FROM console_sessions WHERE email = ? AND token_hash != ?",
                (account.email, token_hash(keep_token or "")),
            )
            record(db, account.organization, account.email, "PASSWORD_CHANGED",
                   "Contraseña cambiada · se cerraron las demás sesiones")

    def begin_two_factor(self, account: Account, password: str) -> dict:
        if account.two_factor:
            raise CuentaEnConflicto("El segundo factor ya está activo.")
        secret = segundo_factor.nuevo_secreto()
        with conexion(self.path) as db:
            db.execute("BEGIN IMMEDIATE")
            self._check_password(db, account.email, password)
            db.execute("UPDATE console_accounts SET totp_pending = ? WHERE email = ?", (secret, account.email))
        return {"secret": secret, "uri": segundo_factor.uri_configuracion(secret, account.email)}

    def _replace_recovery_codes(self, db: sqlite3.Connection, email: str) -> list[str]:
        codes = segundo_factor.nuevos_codigos_recuperacion()
        db.execute("DELETE FROM console_recovery_codes WHERE email = ?", (email,))
        db.executemany(
            "INSERT INTO console_recovery_codes (email, code_hash) VALUES (?, ?)",
            [(email, segundo_factor.resumen_recuperacion(code)) for code in codes],
        )
        return codes

    def confirm_two_factor(self, account: Account, code: str) -> list[str]:
        with conexion(self.path) as db:
            db.execute("BEGIN IMMEDIATE")
            pending = db.execute(
                "SELECT totp_pending FROM console_accounts WHERE email = ? AND totp_secret IS NULL", (account.email,)
            ).fetchone()
            if not pending or not pending[0]:
                raise CuentaEnConflicto("Empieza de nuevo la activación del segundo factor.")
            step = segundo_factor.verificar(pending[0], code, 0)
            if step is None:
                raise CuentaInvalida("El código no coincide. Revisa la hora de tu teléfono y prueba con el siguiente.")
            db.execute("""
                UPDATE console_accounts SET totp_secret = totp_pending, totp_pending = NULL, totp_last_step = ?
                WHERE email = ?
            """, (step, account.email))
            codes = self._replace_recovery_codes(db, account.email)
            record(db, account.organization, account.email, "TWO_FACTOR_ENABLED", "Segundo factor activado")
        return codes

    def disable_two_factor(self, account: Account, password: str, code: str) -> None:
        with conexion(self.path) as db:
            db.execute("BEGIN IMMEDIATE")
            self._check_password(db, account.email, password)
            if not self._consume_factor(db, account.email, account.organization, code):
                raise CuentaInvalida("Código incorrecto o ya utilizado.")
            db.execute(
                "UPDATE console_accounts SET totp_secret = NULL, totp_pending = NULL, totp_last_step = 0 WHERE email = ?",
                (account.email,),
            )
            db.execute("DELETE FROM console_recovery_codes WHERE email = ?", (account.email,))
            record(db, account.organization, account.email, "TWO_FACTOR_DISABLED", "Segundo factor desactivado")

    def regenerate_recovery_codes(self, account: Account, code: str) -> list[str]:
        with conexion(self.path) as db:
            db.execute("BEGIN IMMEDIATE")
            if not account.two_factor or not self._consume_factor(db, account.email, account.organization, code):
                raise CuentaInvalida("Código incorrecto o ya utilizado.")
            codes = self._replace_recovery_codes(db, account.email)
            record(db, account.organization, account.email, "RECOVERY_CODES_REGENERATED",
                   "Códigos de recuperación renovados")
        return codes

    def sign_out_others(self, account: Account, keep_token: str | None) -> int:
        with conexion(self.path) as db:
            closed = db.execute(
                "DELETE FROM console_sessions WHERE email = ? AND token_hash != ?",
                (account.email, token_hash(keep_token or "")),
            ).rowcount
            record(db, account.organization, account.email, "SESSIONS_CLOSED", f"Sesiones cerradas: {closed}")
        return closed

    # --- Usuarios y accesos (administración) --------------------------------------------------

    @staticmethod
    def _require_admin(actor: Account) -> None:
        if actor.role != "admin":
            raise CuentaNoAutorizada("Solo un administrador puede gestionar usuarios.")

    @staticmethod
    def _target(db: sqlite3.Connection, actor: Account, email: str):
        row = db.execute(
            "SELECT role, active FROM console_accounts WHERE email = ? AND organization = ?",
            (email, actor.organization),
        ).fetchone()
        if row is None:
            raise CuentaNoEncontrada("No existe esa cuenta en tu organización.")
        if email == actor.email:
            raise CuentaNoAutorizada("No puedes cambiar tu propio acceso desde aquí.")
        return row

    @staticmethod
    def _keep_an_admin(db: sqlite3.Connection, organization: str, email: str) -> None:
        others = db.execute("""
            SELECT count(*) FROM console_accounts
            WHERE organization = ? AND role = 'admin' AND active = 1 AND email != ?
        """, (organization, email)).fetchone()[0]
        if not others:
            raise CuentaEnConflicto("La organización necesita al menos un administrador activo.")

    def list_users(self, actor: Account) -> list[dict]:
        self._require_admin(actor)
        with conexion(self.path, solo_lectura=True) as db:
            rows = db.execute("""
                SELECT email, role, active, must_change_password, totp_secret IS NOT NULL, last_login_at
                FROM console_accounts WHERE organization = ? ORDER BY email
            """, (actor.organization,)).fetchall()
        return [{
            "email": email, "role": role, "active": bool(active), "mustChangePassword": bool(must_change),
            "twoFactor": bool(two_factor), "lastLogin": last_login, "self": email == actor.email,
        } for email, role, active, must_change, two_factor, last_login in rows]

    def invite(self, actor: Account, email: str, role: str) -> str:
        """Crea la cuenta con una contraseña temporal que hay que cambiar en el primer acceso."""
        self._require_admin(actor)
        email = normalizar_email(email)
        validar_rol(role)
        password = temporary_password()
        salt = secrets.token_bytes(16)
        try:
            with conexion(self.path) as db:
                db.execute("""
                    INSERT INTO console_accounts (email, organization, role, salt, password_hash, must_change_password)
                    VALUES (?, ?, ?, ?, ?, 1)
                """, (email, actor.organization, role, salt, password_hash(password, salt)))
                record(db, actor.organization, actor.email, "USER_CREATED", f"{email} · rol {role}")
        except sqlite3.IntegrityError as error:
            raise CuentaEnConflicto("Ese correo ya tiene una cuenta en Pacifics.") from error
        return password

    def set_role(self, actor: Account, email: str, role: str) -> None:
        self._require_admin(actor)
        validar_rol(role)
        with conexion(self.path) as db:
            db.execute("BEGIN IMMEDIATE")
            current, _ = self._target(db, actor, email)
            if current == role:
                return
            if current == "admin":
                self._keep_an_admin(db, actor.organization, email)
            db.execute("UPDATE console_accounts SET role = ? WHERE email = ?", (role, email))
            record(db, actor.organization, actor.email, "USER_ROLE_CHANGED", f"{email} · {current} → {role}")

    def set_active(self, actor: Account, email: str, active: bool) -> None:
        self._require_admin(actor)
        with conexion(self.path) as db:
            db.execute("BEGIN IMMEDIATE")
            role, current = self._target(db, actor, email)
            if bool(current) == active:
                return
            if not active and role == "admin":
                self._keep_an_admin(db, actor.organization, email)
            db.execute("UPDATE console_accounts SET active = ? WHERE email = ?", (int(active), email))
            if not active:
                db.execute("DELETE FROM console_sessions WHERE email = ?", (email,))
            record(db, actor.organization, actor.email, "USER_ENABLED" if active else "USER_DISABLED", email)

    def reset_password(self, actor: Account, email: str) -> str:
        self._require_admin(actor)
        password = temporary_password()
        salt = secrets.token_bytes(16)
        with conexion(self.path) as db:
            db.execute("BEGIN IMMEDIATE")
            self._target(db, actor, email)
            db.execute(
                "UPDATE console_accounts SET salt = ?, password_hash = ?, must_change_password = 1 WHERE email = ?",
                (salt, password_hash(password, salt), email),
            )
            db.execute("DELETE FROM console_sessions WHERE email = ?", (email,))
            record(db, actor.organization, actor.email, "USER_PASSWORD_RESET", f"{email} · contraseña temporal")
        return password

    def reset_two_factor(self, actor: Account | None, email: str) -> None:
        """Quita el segundo factor de otra cuenta (teléfono perdido). actor=None: desde la terminal del servidor."""
        with conexion(self.path) as db:
            db.execute("BEGIN IMMEDIATE")
            if actor is None:
                row = db.execute("SELECT organization FROM console_accounts WHERE email = ?", (email,)).fetchone()
                if row is None:
                    raise CuentaNoEncontrada("No existe esa cuenta.")
                organization, who = row[0], "terminal del servidor"
            else:
                self._require_admin(actor)
                self._target(db, actor, email)
                organization, who = actor.organization, actor.email
            db.execute(
                "UPDATE console_accounts SET totp_secret = NULL, totp_pending = NULL, totp_last_step = 0 WHERE email = ?",
                (email,),
            )
            db.execute("DELETE FROM console_recovery_codes WHERE email = ?", (email,))
            db.execute("DELETE FROM console_sessions WHERE email = ?", (email,))
            record(db, organization, who, "USER_TWO_FACTOR_RESET", f"{email} · segundo factor retirado")

    # --- Registro de seguridad ----------------------------------------------------------------

    def security_log(self, account: Account) -> list[dict]:
        """Administradores: toda la organización. Resto de roles: solo sus propios eventos."""
        query = "SELECT time, actor, event, detail FROM console_security_log WHERE organization = ?"
        params: tuple = (account.organization,)
        if account.role != "admin":
            query += " AND actor = ?"
            params += (account.email,)
        query += " ORDER BY id DESC LIMIT ?"
        with conexion(self.path, solo_lectura=True) as db:
            rows = db.execute(query, params + (SECURITY_LOG_LIMIT,)).fetchall()
        return [{"time": t, "actor": actor, "event": event, "detail": detail} for t, actor, event, detail in rows]
