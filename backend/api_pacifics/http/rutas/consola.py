from html import escape
from typing import Annotated
from urllib.parse import parse_qs

from fastapi import APIRouter, Depends, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse, HTMLResponse, RedirectResponse

from ...configuracion import DIRECTORIO_PRESENTACION
from ...dominio.cuentas import Account, LOGIN_WINDOW, SESSION_SECONDS
from ..solicitudes import SESSION_COOKIE, current_account, read_body, require_account, require_origin, session_token


CONSOLE_PATH = "/consola_pacifics.html"
CONSOLE_HOME = f"{CONSOLE_PATH}#view=cloud"
CONSOLE_ASSETS = {
    "/acceso_consola.css": "text/css; charset=utf-8",
    "/espacio_consola.css": "text/css; charset=utf-8",
    "/marca_pacifics.png": "image/png",
    "/consola/estilos.css": "text/css; charset=utf-8",
    "/consola/controles.css": "text/css; charset=utf-8",
    "/consola/consola.js": "text/javascript; charset=utf-8",
    "/consola/controles.js": "text/javascript; charset=utf-8",
    "/consola/animaciones/movimiento.css": "text/css; charset=utf-8",
    "/consola/animaciones/transiciones.js": "text/javascript; charset=utf-8",
    "/consola/animaciones/globo.js": "text/javascript; charset=utf-8",
}

router = APIRouter(include_in_schema=False)
OptionalAccount = Annotated[Account | None, Depends(current_account)]


def login_page(request: Request, status=200, message=""):
    page = request.app.state.login_template
    alert = f'<p role="alert">{escape(message)}</p>' if message else ""
    headers = {"Retry-After": str(LOGIN_WINDOW)} if status == 429 else None
    return HTMLResponse(page.replace("{{message}}", alert), status_code=status, headers=headers)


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
    except ValueError:
        return login_page(request, 400, "Revisa el correo y la contraseña.")
    if not email or len(email) > 254 or not 0 < len(password) <= 128:
        return login_page(request, 400, "Revisa el correo y la contraseña.")
    accounts = request.app.state.accounts
    address = request.client.host if request.client else "unknown"
    result, token = await run_in_threadpool(accounts.sign_in, email, password, address, session_token(request))
    if result == "limited":
        return login_page(request, 429, "Demasiados intentos. Espera un minuto.")
    if result == "invalid":
        return login_page(request, 401, "Correo o contraseña incorrectos.")
    response = RedirectResponse(CONSOLE_HOME, status_code=303)
    response.set_cookie(SESSION_COOKIE, token, max_age=SESSION_SECONDS, httponly=True, samesite="strict")
    return response


@router.post("/logout", dependencies=[Depends(require_origin)])
def logout(request: Request):
    request.app.state.accounts.sign_out(session_token(request))
    response = RedirectResponse("/login", status_code=303)
    response.delete_cookie(SESSION_COOKIE, httponly=True, samesite="strict")
    return response


@router.get("/")
@router.get(CONSOLE_PATH)
@router.get("/PACIFICS_v6_.html")
def get_console(request: Request, account: OptionalAccount):
    if account is None:
        return RedirectResponse("/login", status_code=303)
    before, after = request.app.state.console_template
    account_panel = (
        f'<div class="console-account"><b>{escape(account.organization)}</b>'
        f'<small>{escape(account.email)}</small>'
        '<form action="/logout" method="post"><button type="submit">Cerrar sesión</button></form></div>'
    )
    return HTMLResponse(before + account_panel + after)


def console_asset(request: Request):
    path = request.url.path
    headers = {"Cache-Control": "private, no-cache"} if path.startswith("/consola/") else None
    return FileResponse(DIRECTORIO_PRESENTACION / "estaticos" / path.lstrip("/"),
                        media_type=CONSOLE_ASSETS[path], headers=headers)


for path in CONSOLE_ASSETS:
    dependencies = [Depends(require_account)] if path.startswith("/consola/") else []
    router.add_api_route(path, console_asset, methods=["GET"], dependencies=dependencies)
