"""Persistencia del escenario y su auditoría en SQLite."""

import json
import sqlite3
from collections.abc import Callable
from pathlib import Path

from ..dominio.escenario import EstadoEscenario, initial_state
from .sqlite import conexion


class RepositorioEscenario:
    def __init__(self, path: Path) -> None:
        self.path = path

    def leer(self, organizacion: str) -> EstadoEscenario:
        with conexion(self.path, solo_lectura=True) as db:
            return self._leer(db, organizacion)

    def actualizar(
        self,
        organizacion: str,
        actor: str,
        accion: str,
        transicion: Callable[[EstadoEscenario], EstadoEscenario],
    ) -> EstadoEscenario:
        with conexion(self.path) as db:
            db.execute("BEGIN IMMEDIATE")
            estado = transicion(self._leer(db, organizacion))
            db.execute("""
                INSERT INTO organization_state (organization, data) VALUES (?, ?)
                ON CONFLICT (organization) DO UPDATE SET data = excluded.data
            """, (organizacion, json.dumps(estado)))
            db.execute("""
                INSERT INTO console_audit (organization, actor, action, time) VALUES (?, ?, ?, ?)
            """, (organizacion, actor, accion, estado["logs"][0]["time"]))
            return estado

    @staticmethod
    def _leer(db: sqlite3.Connection, organizacion: str) -> EstadoEscenario:
        row = db.execute("SELECT data FROM organization_state WHERE organization = ?", (organizacion,)).fetchone()
        return json.loads(row[0]) if row else initial_state()
