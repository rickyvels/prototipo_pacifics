"""Casos de uso del escenario de demostración."""

import json
from pathlib import Path

from ..dominio.cuentas import Account
from ..dominio.escenario import AccionEscenario, EstadoEscenario, apply_action, authorize_action, permitted_actions
from ..persistencia.escenario import RepositorioEscenario


class EstadoConsola(EstadoEscenario):
    inventory: list[dict[str, str]]
    permissions: list[str]


class ServicioEscenario:
    def __init__(self, repositorio: RepositorioEscenario, ruta_inventario: Path) -> None:
        self.repositorio = repositorio
        self.inventario: list[dict[str, str]] = json.loads(ruta_inventario.read_text(encoding="utf-8"))

    def consultar(self, cuenta: Account) -> EstadoConsola:
        return {
            **self.repositorio.leer(cuenta.organization),
            "inventory": self.inventario,
            "permissions": permitted_actions(cuenta.role),
        }

    def ejecutar(self, cuenta: Account, comando: AccionEscenario) -> EstadoEscenario:
        authorize_action(cuenta.role, comando.tipo)
        return self.repositorio.actualizar(
            cuenta.organization,
            cuenta.email,
            comando.tipo,
            lambda estado: apply_action(estado, comando, cuenta.email),
        )
