from html import escape
from pathlib import PurePosixPath
from typing import Annotated
from urllib.parse import parse_qs

from fastapi import APIRouter, Depends, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse, HTMLResponse, RedirectResponse

from ...configuracion import DIRECTORIO_PRESENTACION
from ...dominio.cuentas import FACTOR_WINDOW, LOGIN_WINDOW, SESSION_SECONDS, Account
from ..solicitudes import (
    SESSION_COOKIE, client_address, current_account, read_body, require_account, require_origin, session_token,
)


CONSOLE_PATH = "/consola_pacifics.html"
CONSOLE_HOME = f"{CONSOLE_PATH}#view=command"
CONSOLE_ASSETS = {
    "/acceso_consola.css": "css/acceso_consola.css",
    "/espacio_consola.css": "css/espacio_consola.css",
    "/inicio_sesion.js": "js/inicio_sesion.js",
    "/marca_pacifics.png": "imagenes/marca_pacifics.png",
    "/consola/imagenes/mapa_globo.png": "imagenes/mapa_globo.png",
    **{
        f"/consola/{name}": f"css/{name}"
        for name in (
            "estilos.css", "controles.css", "inventario.css", "consola_v7.css", "animaciones/movimiento.css",
        )
    },
    **{
        f"/consola/{name}": f"js/{name}"
        for name in (
            "estado.js", "componentes.js", "resumenes.js", "grafo.js", "decisiones.js",
            "simulacion.js", "busqueda.js", "hallazgos.js", "consola.js", "controles.js",
            "inventario.js", "vistas_operacion.js", "vistas_respuesta.js", "vistas_gobernanza.js",
            "vistas_cuenta.js", "vistas_core.js", "animaciones/transiciones.js", "animaciones/globo.js",
        )
    },
}
ASSET_MEDIA_TYPES = {
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".png": "image/png",
}

ROLE_NAMES = {"viewer": "Lectura", "analyst": "Analista", "admin": "Administración"}

router = APIRouter(include_in_schema=False)
OptionalAccount = Annotated[Account | None, Depends(current_account)]


LOGIN_MESSAGES = {
    "limited": (429, "Demasiados intentos. Espera un minuto."),
    "invalid": (401, "Correo o contraseña incorrectos."),
    "second-factor": (401, "Esta cuenta usa segundo factor. Escribe el código de tu app de autenticación "
                           "o uno de tus códigos de recuperación."),
    "invalid-code": (401, "Código incorrecto o ya utilizado."),
    "factor-limited": (429, "Demasiados códigos incorrectos para esta cuenta. Espera 15 minutos."),
}


def login_page(request: Request, status=200, message="", *, email="", factor=False):
    page = request.app.state.login_template
    alert = f'<p role="alert">{escape(message)}</p>' if message else ""
    retry = FACTOR_WINDOW if "15 minutos" in message else LOGIN_WINDOW
    headers = {"Retry-After": str(retry)} if status == 429 else None
    page = (page.replace("{{message}}", alert)
                .replace("{{email}}", escape(email, quote=True))
                .replace("{{factor_open}}", " open" if factor else ""))
    return HTMLResponse(page, status_code=status, headers=headers)


@router.get("/login")
def get_login(request: Request, account: OptionalAccount):
    if account:
        return RedirectResponse(CONSOLE_HOME, status_code=303)
    return login_page(request)


@router.post("/login", dependencies=[Depends(require_origin)])
async def login(request: Request):
    body = await read_body(request, "application/x-www-form-urlencoded")
    try:
        form = parse_qs(body.decode("utf-8"), max_num_fields=4)
        email = form.get("email", [""])[0].strip().lower()
        password = form.get("password", [""])[0]
        code = form.get("code", [""])[0]
    except ValueError:
        return login_page(request, 400, "Revisa el correo y la contraseña.")
    if not email or len(email) > 254 or not 0 < len(password) <= 128 or len(code) > 32:
        return login_page(request, 400, "Revisa el correo y la contraseña.")
    accounts = request.app.state.accounts
    address = client_address(request)
    result, token = await run_in_threadpool(
        accounts.sign_in, email, password, address, session_token(request), code,
    )
    if result != "ok":
        status, message = LOGIN_MESSAGES[result]
        factor = result in {"second-factor", "invalid-code", "factor-limited"} or bool(code)
        return login_page(request, status, message, email=email if factor else "", factor=factor)
    response = RedirectResponse(CONSOLE_HOME, status_code=303)
    response.set_cookie(
        SESSION_COOKIE, token, max_age=SESSION_SECONDS, httponly=True, samesite="strict",
        secure=request.app.state.secure_cookies,
    )
    return response


@router.post("/logout", dependencies=[Depends(require_origin)])
def logout(request: Request):
    request.app.state.accounts.sign_out(session_token(request))
    response = RedirectResponse("/login", status_code=303)
    response.delete_cookie(SESSION_COOKIE, httponly=True, samesite="strict", secure=request.app.state.secure_cookies)
    return response


@router.get("/")
@router.get(CONSOLE_PATH)
@router.get("/PACIFICS_v6_.html")
def get_console(request: Request, account: OptionalAccount):
    if account is None:
        return RedirectResponse("/login", status_code=303)
    before, after = request.app.state.console_template
    account_panel = (
        f'<details class="account-menu"><summary class="account-chip">{escape(account.organization)}</summary>'
        f'<div class="account-pop" role="group" aria-label="Tu cuenta"><b>{escape(account.email)}</b>'
        f'<small>{escape(account.organization)} · {escape(ROLE_NAMES.get(account.role, account.role))}</small>'
        '<button type="button" data-view="security">Mi seguridad</button>'
        '<form action="/logout" method="post"><button type="submit">Cerrar sesión</button></form></div></details>'
    )
    return HTMLResponse(before + account_panel + after)


def console_asset(request: Request):
    path = request.url.path
    headers = {"Cache-Control": "private, no-cache"} if path.startswith("/consola/") else None
    relative_path = PurePosixPath(CONSOLE_ASSETS[path])
    return FileResponse(
        DIRECTORIO_PRESENTACION / "estaticos" / relative_path,
        media_type=ASSET_MEDIA_TYPES[relative_path.suffix],
        headers=headers,
    )


for path in CONSOLE_ASSETS:
    dependencies = [Depends(require_account)] if path.startswith("/consola/") else []
    router.add_api_route(path, console_asset, methods=["GET"], dependencies=dependencies)
