from email.message import Message
from typing import Annotated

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
    origin = request.headers.get("origin")
    host = request.headers.get("host")
    if origin not in request.app.state.origins or origin != f"{request.url.scheme}://{host}":
        raise RequestError(403, "Origen de solicitud inválido")


def session_token(request: Request):
    return request.cookies.get(SESSION_COOKIE)


def current_account(request: Request, token: Annotated[str | None, Depends(session_cookie)]):
    return request.app.state.accounts.session(token)


def require_account(account: Annotated[Account | None, Depends(current_account)]) -> Account:
    if account is None:
        raise RequestError(401, "Inicia sesión en la consola")
    return account


ActiveAccount = Annotated[Account, Depends(require_account)]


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
