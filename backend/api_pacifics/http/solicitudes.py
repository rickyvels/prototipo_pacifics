from email.message import Message
from typing import Annotated
from urllib.parse import urlsplit

from fastapi import Depends, Request
from fastapi.security import APIKeyCookie
from starlette.requests import ClientDisconnect

from ..dominio.cuentas import Account


SESSION_COOKIE = "pacifics_session"
session_cookie = APIKeyCookie(name=SESSION_COOKIE, auto_error=False)


class RequestError(Exception):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status


def require_origin(request: Request):
    # El origen debe estar en la lista permitida y apuntar al mismo host que recibe la petición.
    # No se compara el esquema de la URL interna: detrás de un proxy con HTTPS la aplicación
    # recibe HTTP, pero el esquema ya está fijado por el origen permitido.
    origin = request.headers.get("origin")
    host = request.headers.get("host")
    if origin not in request.app.state.origins or urlsplit(origin).netloc != host:
        raise RequestError(403, "Origen de solicitud inválido")


def client_address(request: Request) -> str:
    """Dirección del visitante para limitar los intentos de inicio de sesión.

    Con proxies de confianza delante se toma la entrada de X-Forwarded-For que añadió el
    proxy más externo de los configurados; las anteriores las puede escribir el visitante.
    """
    hops = request.app.state.proxy_hops
    if hops:
        forwarded = [
            part.strip()
            for header in request.headers.getlist("x-forwarded-for")
            for part in header.split(",")
            if part.strip()
        ]
        if len(forwarded) >= hops:
            return forwarded[-hops]
    return request.client.host if request.client else "unknown"


def session_token(request: Request):
    return request.cookies.get(SESSION_COOKIE)


def current_account(request: Request, token: Annotated[str | None, Depends(session_cookie)]):
    return request.app.state.accounts.session(token)


def require_account(account: Annotated[Account | None, Depends(current_account)]) -> Account:
    if account is None:
        raise RequestError(401, "Inicia sesión en la consola")
    return account


ActiveAccount = Annotated[Account, Depends(require_account)]


def require_ready_account(account: ActiveAccount) -> Account:
    """Cuenta con sesión que ya cambió su contraseña temporal."""
    if account.must_change_password:
        raise RequestError(403, "Cambia tu contraseña temporal para continuar.")
    return account


ReadyAccount = Annotated[Account, Depends(require_ready_account)]


async def read_body(request: Request, media_type: str, max_bytes: int = 4096) -> bytes:
    content_type = Message()
    content_type["content-type"] = request.headers.get("content-type", "")
    if content_type.get_content_type() != media_type:
        raise RequestError(415, "Formato de solicitud no admitido")
    try:
        declared = int(request.headers["content-length"]) if "content-length" in request.headers else None
    except ValueError as error:
        raise RequestError(400, "Tamaño de solicitud inválido") from error
    if declared is not None and declared <= 0:
        raise RequestError(400, "Tamaño de solicitud inválido")
    if declared is not None and declared > max_bytes:
        raise RequestError(413, "El cuerpo supera el tamaño permitido")
    body = bytearray()
    try:
        async for chunk in request.stream():
            if len(body) + len(chunk) > max_bytes:
                raise RequestError(413, "El cuerpo supera el tamaño permitido")
            body.extend(chunk)
    except ClientDisconnect as error:
        raise RequestError(400, "Cuerpo de solicitud incompleto") from error
    if declared is not None and len(body) != declared:
        raise RequestError(400, "Cuerpo de solicitud incompleto")
    if not body:
        raise RequestError(400, "Tamaño de solicitud inválido")
    return bytes(body)
