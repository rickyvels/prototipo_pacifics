"""Manage the local SQLite schema outside the HTTP and account services."""

import sqlite3
from collections.abc import Iterator
from contextlib import closing, contextmanager
from pathlib import Path

from ..configuracion import DIRECTORIO_MIGRACIONES


SCHEMA_VERSION = 6
MIGRACIONES = (
    (4, "004_esquema_base.sql"),
    (5, "005_seguridad_cuentas.sql"),
    (6, "006_intentos_por_sesion.sql"),
)
MIGRATION_COMMAND = "python backend/sever.py migrate"


@contextmanager
def conexion(path: Path, *, solo_lectura: bool = False) -> Iterator[sqlite3.Connection]:
    if solo_lectura:
        uri = path.resolve().as_uri() + "?mode=ro"
        db = sqlite3.connect(uri, uri=True)
    else:
        db = sqlite3.connect(path)
    with closing(db), db:
        yield db


def schema_version(db):
    return db.execute("PRAGMA user_version").fetchone()[0]


def require_schema(path):
    if not path.is_file():
        raise ValueError(f"Falta la base SQLite. Ejecuta {MIGRATION_COMMAND}.")
    with conexion(path, solo_lectura=True) as db:
        version = schema_version(db)
    if version > SCHEMA_VERSION:
        raise ValueError(f"La base usa un esquema más reciente ({version}).")
    if version != SCHEMA_VERSION:
        raise ValueError(f"El esquema SQLite necesita una migración. Ejecuta {MIGRATION_COMMAND}.")


def migrate(path):
    path.parent.mkdir(parents=True, exist_ok=True)
    with conexion(path) as db:
        version = schema_version(db)
        if version > SCHEMA_VERSION:
            raise ValueError(f"La base usa un esquema más reciente ({version}).")
        for destino, archivo in MIGRACIONES:
            if schema_version(db) < destino:
                db.executescript((DIRECTORIO_MIGRACIONES / archivo).read_text(encoding="utf-8"))
        return schema_version(db)
