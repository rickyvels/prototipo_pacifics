"""Rutas y valores predeterminados del entorno local y del servidor publicado."""

from pathlib import Path
from urllib.parse import urlsplit


DIRECTORIO_BACKEND = Path(__file__).resolve().parents[1]
BASE_DATOS_LOCAL = DIRECTORIO_BACKEND / ".pacifics-data" / "demo.sqlite3"
DIRECTORIO_DATOS = DIRECTORIO_BACKEND / "datos"
DIRECTORIO_MIGRACIONES = DIRECTORIO_BACKEND / "migraciones"
DIRECTORIO_PRESENTACION = DIRECTORIO_BACKEND / "presentacion"
PUERTO_LOCAL = 8000
HOST_LOCAL = "127.0.0.1"
HOSTS_LOCALES = {"127.0.0.1", "localhost", "::1"}

# Variables de entorno que usa el servidor publicado (por ejemplo, en el contenedor de Docker).
VARIABLE_BASE_DATOS = "PACIFICS_DB"
VARIABLE_HOST = "PACIFICS_HOST"
VARIABLE_PUERTO = "PORT"
VARIABLE_ORIGEN_PUBLICO = "PACIFICS_PUBLIC_ORIGIN"
VARIABLE_SALTOS_PROXY = "PACIFICS_PROXY_HOPS"


def normalizar_origen_publico(valor: str) -> str:
    """Devuelve el origen (esquema://host[:puerto]) con el que los navegadores abren la consola.

    Fuera de localhost se exige HTTPS, porque la cookie de sesión solo viaja cifrada.
    """
    partes = urlsplit(valor.strip())
    if partes.scheme not in {"http", "https"} or not partes.hostname:
        raise ValueError("El origen público debe tener la forma https://app.ejemplo.com.")
    if partes.path not in {"", "/"} or partes.query or partes.fragment or partes.username or partes.password:
        raise ValueError("El origen público no puede llevar ruta, parámetros ni credenciales.")
    if partes.scheme != "https" and partes.hostname not in HOSTS_LOCALES:
        raise ValueError("El origen público debe usar HTTPS.")
    return f"{partes.scheme}://{partes.netloc}".lower()
