"""Mi seguridad (contraseña, segundo factor, sesiones) y Usuarios y accesos (administración)."""

from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Request
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, ConfigDict, Field, ValidationError

from ...dominio.cuentas import PASSWORD_MAX
from ...persistencia.cuentas import Accounts
from ..solicitudes import ActiveAccount, ReadyAccount, RequestError, read_body, require_origin, session_token


router = APIRouter(tags=["Cuenta y accesos"])
Role = Literal["viewer", "analyst", "admin"]


class Strict(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")


class PasswordChange(Strict):
    current: str = Field(max_length=PASSWORD_MAX)
    new: str = Field(max_length=PASSWORD_MAX)


class PasswordOnly(Strict):
    password: str = Field(max_length=PASSWORD_MAX)


class CodeOnly(Strict):
    code: str = Field(max_length=32)


class PasswordAndCode(Strict):
    password: str = Field(max_length=PASSWORD_MAX)
    code: str = Field(max_length=32)


class NewUser(Strict):
    email: str = Field(max_length=254)
    role: Role


class UserRole(Strict):
    email: str = Field(max_length=254)
    role: Role


class UserState(Strict):
    email: str = Field(max_length=254)
    active: bool


class UserOnly(Strict):
    email: str = Field(max_length=254)


def get_accounts(request: Request) -> Accounts:
    return request.app.state.accounts


AccountsService = Annotated[Accounts, Depends(get_accounts)]


async def parse(request: Request, model: type[Strict]) -> Strict:
    body = await read_body(request, "application/json")
    try:
        return model.model_validate_json(body)
    except ValidationError as error:
        raise RequestError(400, "Cuerpo de solicitud inválido") from error


def body(model: type[Strict]):
    """Cuerpo JSON validado.

    Va siempre como primer parámetro de la ruta: FastAPI resuelve las dependencias en ese orden, y la
    cuenta debe leerse cuando el cuerpo ya llegó. Al revés, quien retiene el cuerpo conservaría los
    permisos que tenía al enviar las cabeceras aunque entretanto se los quiten.
    """
    async def dependency(request: Request):
        return await parse(request, model)
    return Depends(dependency)


ORIGIN = [Depends(require_origin)]


@router.get("/api/cuenta")
def get_profile(account: ActiveAccount, accounts: AccountsService):
    return accounts.profile(account)


@router.post("/api/cuenta/contrasena", dependencies=ORIGIN)
async def change_password(data: Annotated[PasswordChange, body(PasswordChange)],
                          request: Request, account: ActiveAccount, accounts: AccountsService):
    await run_in_threadpool(accounts.change_password, account, data.current, data.new, session_token(request))
    return {"ok": True}


@router.post("/api/cuenta/segundo-factor/iniciar", dependencies=ORIGIN)
async def begin_two_factor(data: Annotated[PasswordOnly, body(PasswordOnly)],
                           request: Request, account: ReadyAccount, accounts: AccountsService):
    return await run_in_threadpool(accounts.begin_two_factor, account, data.password, session_token(request))


@router.post("/api/cuenta/segundo-factor/confirmar", dependencies=ORIGIN)
def confirm_two_factor(data: Annotated[CodeOnly, body(CodeOnly)],
                       request: Request, account: ReadyAccount, accounts: AccountsService):
    return {"recoveryCodes": accounts.confirm_two_factor(account, data.code, session_token(request))}


@router.post("/api/cuenta/segundo-factor/desactivar", dependencies=ORIGIN)
async def disable_two_factor(data: Annotated[PasswordAndCode, body(PasswordAndCode)],
                             request: Request, account: ReadyAccount, accounts: AccountsService):
    await run_in_threadpool(
        accounts.disable_two_factor, account, data.password, data.code, session_token(request),
    )
    return {"ok": True}


@router.post("/api/cuenta/segundo-factor/codigos", dependencies=ORIGIN)
def regenerate_recovery_codes(data: Annotated[CodeOnly, body(CodeOnly)],
                              request: Request, account: ReadyAccount, accounts: AccountsService):
    return {"recoveryCodes": accounts.regenerate_recovery_codes(account, data.code, session_token(request))}


@router.post("/api/cuenta/sesiones/cerrar-otras", dependencies=ORIGIN)
def sign_out_others(request: Request, account: ActiveAccount, accounts: AccountsService):
    return {"closed": accounts.sign_out_others(account, session_token(request))}


@router.get("/api/organizacion/usuarios")
def list_users(account: ReadyAccount, accounts: AccountsService):
    return accounts.list_users(account)


@router.post("/api/organizacion/usuarios", dependencies=ORIGIN)
def invite_user(data: Annotated[NewUser, body(NewUser)], account: ReadyAccount, accounts: AccountsService):
    return {"temporaryPassword": accounts.invite(account, data.email, data.role)}


@router.post("/api/organizacion/usuarios/rol", dependencies=ORIGIN)
def set_role(data: Annotated[UserRole, body(UserRole)], account: ReadyAccount, accounts: AccountsService):
    accounts.set_role(account, data.email.strip().lower(), data.role)
    return {"ok": True}


@router.post("/api/organizacion/usuarios/estado", dependencies=ORIGIN)
def set_active(data: Annotated[UserState, body(UserState)], account: ReadyAccount, accounts: AccountsService):
    accounts.set_active(account, data.email.strip().lower(), data.active)
    return {"ok": True}


@router.post("/api/organizacion/usuarios/restablecer-contrasena", dependencies=ORIGIN)
def reset_password(data: Annotated[UserOnly, body(UserOnly)], account: ReadyAccount, accounts: AccountsService):
    return {"temporaryPassword": accounts.reset_password(account, data.email.strip().lower())}


@router.post("/api/organizacion/usuarios/quitar-segundo-factor", dependencies=ORIGIN)
def reset_two_factor(data: Annotated[UserOnly, body(UserOnly)], account: ReadyAccount, accounts: AccountsService):
    accounts.reset_two_factor(account, data.email.strip().lower())
    return {"ok": True}
