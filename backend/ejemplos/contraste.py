"""Ejemplo independiente de contraste de dos fuentes ficticias de Bahía Sur."""
import csv
import json
from pathlib import Path

CARPETA = Path(__file__).resolve().parent


def permiso(fila):
    return fila["cuenta"], fila["recurso"], fila["accion"]


def contrastar(revision, directorio):
    estados = {fila["estado"] for fila in directorio if permiso(fila) == permiso(revision)}
    if not estados:
        return "Falta evidencia"
    if estados != {revision["estado"]}:
        return "Pendiente por discrepancia"
    if revision["estado"] == "retirado":
        return "Retirada confirmada en la muestra"
    if revision["estado"] == "vigente":
        return "Permiso vigente en ambas fuentes"
    return "Estado desconocido"


def casos():
    directorio = json.loads((CARPETA / "directorio.json").read_text(encoding="utf-8"))
    with (CARPETA / "pagos.csv").open(encoding="utf-8", newline="") as archivo:
        for fila in csv.DictReader(archivo):
            yield fila["caso"], contrastar(fila, directorio)


if __name__ == "__main__":
    for caso, resultado in casos():
        print(caso, resultado)
