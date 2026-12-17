"""Segundo factor: códigos temporales (TOTP, RFC 6238) y códigos de recuperación de un solo uso.

Funciona con cualquier app de autenticación (Google Authenticator, Microsoft Authenticator,
1Password, Authy…). No depende de servicios externos.
"""

import base64
import hashlib
import hmac
import secrets
import struct
import time
from urllib.parse import quote


PASO_SEGUNDOS = 30
DIGITOS = 6
TOLERANCIA_PASOS = 1
CODIGOS_RECUPERACION = 10
EMISOR = "Pacifics"
# Sin caracteres que se confunden al copiarlos a mano (0/o, 1/l/i).
ALFABETO_RECUPERACION = "abcdefghjkmnpqrstuvwxyz23456789"


def nuevo_secreto() -> str:
    return base64.b32encode(secrets.token_bytes(20)).decode("ascii").rstrip("=")


def _clave(secreto: str) -> bytes:
    return base64.b32decode(secreto.upper() + "=" * (-len(secreto) % 8))


def codigo(secreto: str, paso: int) -> str:
    resumen = hmac.new(_clave(secreto), struct.pack(">Q", paso), hashlib.sha1).digest()
    inicio = resumen[-1] & 0x0F
    valor = struct.unpack(">I", resumen[inicio:inicio + 4])[0] & 0x7FFFFFFF
    return str(valor % 10 ** DIGITOS).zfill(DIGITOS)


def paso_actual(ahora: float | None = None) -> int:
    return int((time.time() if ahora is None else ahora) // PASO_SEGUNDOS)


def normalizar_codigo(entrada: str) -> str | None:
    limpio = entrada.replace(" ", "").replace("-", "")
    return limpio if len(limpio) == DIGITOS and limpio.isascii() and limpio.isdigit() else None


def verificar(secreto: str, entrada: str, ultimo_paso: int, ahora: float | None = None) -> int | None:
    """Devuelve el paso del código si es válido y posterior al último usado (evita reutilizarlo)."""
    candidato = normalizar_codigo(entrada)
    if candidato is None:
        return None
    actual = paso_actual(ahora)
    for paso in range(actual - TOLERANCIA_PASOS, actual + TOLERANCIA_PASOS + 1):
        if paso > ultimo_paso and hmac.compare_digest(codigo(secreto, paso), candidato):
            return paso
    return None


def uri_configuracion(secreto: str, email: str) -> str:
    etiqueta = quote(f"{EMISOR}:{email}", safe="")
    return (
        f"otpauth://totp/{etiqueta}?secret={secreto}&issuer={EMISOR}"
        f"&algorithm=SHA1&digits={DIGITOS}&period={PASO_SEGUNDOS}"
    )


def nuevos_codigos_recuperacion() -> list[str]:
    def bloque() -> str:
        return "".join(secrets.choice(ALFABETO_RECUPERACION) for _ in range(5))
    return [f"{bloque()}-{bloque()}" for _ in range(CODIGOS_RECUPERACION)]


def normalizar_recuperacion(entrada: str) -> str | None:
    limpio = entrada.strip().lower().replace(" ", "").replace("-", "")
    if len(limpio) != 10 or any(caracter not in ALFABETO_RECUPERACION for caracter in limpio):
        return None
    return f"{limpio[:5]}-{limpio[5:]}"


def resumen_recuperacion(codigo_recuperacion: str) -> bytes:
    return hashlib.sha256(codigo_recuperacion.encode()).digest()
