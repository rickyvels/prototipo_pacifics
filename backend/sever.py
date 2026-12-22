"""Command-line entry point for the PACIFICS API."""

import argparse
import os
import sqlite3
from getpass import getpass
from pathlib import Path

from api_pacifics.configuracion import (
    BASE_DATOS_LOCAL, HOST_LOCAL, HOSTS_LOCALES, PUERTO_LOCAL, VARIABLE_BASE_DATOS, VARIABLE_HOST,
    VARIABLE_ORIGEN_PUBLICO, VARIABLE_PUERTO, VARIABLE_SALTOS_PROXY,
)
from api_pacifics.dominio.cuentas import ROLES
from api_pacifics.persistencia.cuentas import Accounts
from api_pacifics.persistencia.sqlite import migrate, require_schema


def entero_de_entorno(nombre, predeterminado):
    valor = os.environ.get(nombre, "").strip()
    try:
        return int(valor) if valor else predeterminado
    except ValueError:
        raise SystemExit(f"La variable {nombre} debe ser un número entero.") from None


def main():
    parser = argparse.ArgumentParser(description="Servidor de la consola PACIFICS V6")
    parser.add_argument("--port", type=int, default=entero_de_entorno(VARIABLE_PUERTO, PUERTO_LOCAL))
    parser.add_argument("--db", type=Path, default=Path(os.environ.get(VARIABLE_BASE_DATOS) or BASE_DATOS_LOCAL))
    parser.add_argument("--host", default=os.environ.get(VARIABLE_HOST) or HOST_LOCAL,
                        help="Interfaz de red. Fuera de 127.0.0.1 hace falta --public-origin.")
    parser.add_argument("--public-origin", default=os.environ.get(VARIABLE_ORIGEN_PUBLICO) or None,
                        help="Dirección pública de la consola, por ejemplo https://consola.example.com")
    parser.add_argument("--proxy-hops", type=int, default=entero_de_entorno(VARIABLE_SALTOS_PROXY, 0),
                        help="Proxies de confianza delante del servidor (0 en local)")
    commands = parser.add_subparsers(dest="command")
    commands.add_parser("migrate", help="Preparar o actualizar el esquema SQLite")
    user = commands.add_parser("create-user", help="Crear una cuenta y asignarle una organización local")
    user.add_argument("email")
    user.add_argument("--org", required=True)
    user.add_argument("--role", choices=ROLES, default="viewer")
    reset = commands.add_parser("reset-2fa", help="Quitar el segundo factor de una cuenta (teléfono perdido)")
    reset.add_argument("email")
    args = parser.parse_args()
    try:
        if args.command == "migrate":
            version = migrate(args.db)
            print(f"Base SQLite preparada (esquema {version}): {args.db.resolve()}")
            return
        if args.command in {"create-user", "reset-2fa"}:
            require_schema(args.db)
        if args.command == "reset-2fa":
            Accounts(args.db).reset_two_factor(None, args.email.strip().lower())
            print(f"Segundo factor retirado de {args.email.strip().lower()}. Sus sesiones se cerraron.")
            return
    except (OSError, sqlite3.Error, ValueError, LookupError) as error:
        parser.error(str(error))
    if args.command == "create-user":
        email = args.email.strip().lower()
        org = args.org.strip().lower()
        if not 0 < len(org) <= 80 or not 0 < len(email) <= 254 or "@" not in email:
            parser.error("Especifica un correo válido y una organización de hasta 80 caracteres.")
        password = getpass("Contraseña: ")
        if password != getpass("Confirma la contraseña: "):
            parser.error("Las contraseñas no coinciden.")
        try:
            Accounts(args.db).create(email, org, args.role, password)
        except ValueError as error:
            parser.error(str(error))
        except sqlite3.IntegrityError:
            parser.error("Ya existe una cuenta con ese correo.")
        print(f"Cuenta creada para {email} en {org} ({args.role}).")
        return
    import uvicorn

    from api_pacifics.aplicacion import create_app

    if args.host not in HOSTS_LOCALES and not args.public_origin:
        parser.error("Para escuchar fuera de este equipo indica --public-origin (o PACIFICS_PUBLIC_ORIGIN).")
    try:
        app = create_app(args.db, port=args.port, public_origin=args.public_origin, proxy_hops=args.proxy_hops)
    except (OSError, sqlite3.Error, ValueError) as error:
        parser.error(str(error))
    uvicorn.run(app, host=args.host, port=args.port, proxy_headers=False, server_header=False)


if __name__ == "__main__":
    main()
