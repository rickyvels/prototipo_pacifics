import re
from dataclasses import dataclass


SESSION_SECONDS = 8 * 60 * 60
LOGIN_WINDOW = 60
LOGIN_ATTEMPTS = 5
# Intentos de segundo factor por cuenta al iniciar sesión, aunque lleguen desde direcciones distintas.
FACTOR_WINDOW = 15 * 60
FACTOR_ATTEMPTS = 10
# Códigos o contraseñas incorrectos dentro de una sesión abierta antes de cerrarla. Se cuentan por
# sesión y no por cuenta: así una sesión robada no puede bloquear el acceso de su dueño.
SESSION_CHECKS = 10
ROLES = ("viewer", "analyst", "admin")
PASSWORD_MIN = 12
PASSWORD_MAX = 128
EMAIL_PATTERN = re.compile(r"^[^@\s]{1,64}@[^@\s]+\.[^@\s]+$")


@dataclass(frozen=True)
class Account:
    email: str
    organization: str
    role: str
    must_change_password: bool = False
    two_factor: bool = False


class CuentaInvalida(ValueError):
    """Datos incorrectos (400)."""


class CuentaNoEncontrada(LookupError):
    """La cuenta no existe en la organización de quien la pide (404)."""


class CuentaEnConflicto(ValueError):
    """El estado actual no permite la operación (409)."""


class CuentaNoAutorizada(PermissionError):
    """El rol o la propia cuenta no permiten la operación (403)."""


class SesionCerrada(PermissionError):
    """La sesión terminó o se cerró por demasiados códigos o contraseñas incorrectos (401)."""


def validar_contrasena(password: str) -> None:
    if not PASSWORD_MIN <= len(password) <= PASSWORD_MAX:
        raise CuentaInvalida(f"Usa una contraseña de {PASSWORD_MIN} a {PASSWORD_MAX} caracteres.")


def normalizar_email(email: str) -> str:
    email = email.strip().lower()
    if len(email) > 254 or not EMAIL_PATTERN.match(email):
        raise CuentaInvalida("Escribe un correo válido.")
    return email


def validar_rol(role: str) -> None:
    if role not in ROLES:
        raise CuentaInvalida("Rol inválido.")
