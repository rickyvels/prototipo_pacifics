"""Command-line entry point for the PACIFICS API."""

import argparse
import sqlite3
from getpass import getpass
from pathlib import Path

from api_pacifics.configuracion import BASE_DATOS_LOCAL, PUERTO_LOCAL
from api_pacifics.dominio.cuentas import ROLES
from api_pacifics.persistencia.cuentas import Accounts
from api_pacifics.persistencia.sqlite import migrate, require_schema


def main():
    parser = argparse.ArgumentParser(description="Servidor local de PACIFICS V6")
    parser.add_argument("--port", type=int, default=PUERTO_LOCAL)
    parser.add_argument("--db", type=Path, default=BASE_DATOS_LOCAL)
    commands = parser.add_subparsers(dest="command")
    commands.add_parser("migrate", help="Preparar o actualizar el esquema SQLite")
    user = commands.add_parser("create-user", help="Crear una cuenta y asignarle una organización local")
    user.add_argument("email")
    user.add_argument("--org", required=True)
    user.add_argument("--role", choices=ROLES, default="viewer")
    args = parser.parse_args()
    try:
        if args.command == "migrate":
            version = migrate(args.db)
            print(f"Base SQLite preparada (esquema {version}): {args.db.resolve()}")
            return
        if args.command == "create-user":
            require_schema(args.db)
    except (OSError, sqlite3.Error, ValueError) as error:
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

    try:
        app = create_app(args.db, port=args.port)
    except (OSError, sqlite3.Error, ValueError) as error:
        parser.error(str(error))
    uvicorn.run(app, host="127.0.0.1", port=args.port, proxy_headers=False)


if __name__ == "__main__":
    main()
