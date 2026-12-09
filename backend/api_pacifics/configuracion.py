"""Rutas y valores predeterminados del entorno local."""

from pathlib import Path


DIRECTORIO_BACKEND = Path(__file__).resolve().parents[1]
BASE_DATOS_LOCAL = DIRECTORIO_BACKEND / ".pacifics-data" / "demo.sqlite3"
DIRECTORIO_DATOS = DIRECTORIO_BACKEND / "datos"
DIRECTORIO_MIGRACIONES = DIRECTORIO_BACKEND / "migraciones"
DIRECTORIO_PRESENTACION = DIRECTORIO_BACKEND / "presentacion"
PUERTO_LOCAL = 8000
