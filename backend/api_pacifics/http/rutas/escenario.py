from typing import Annotated

from fastapi import APIRouter, Depends, Request
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, ConfigDict, Field, ValidationError

from ...dominio.escenario import MAX_LONGITUD_COMENTARIO, AccionEscenario
from ...servicios.escenario import ServicioEscenario
from ..solicitudes import ReadyAccount, RequestError, read_body, require_origin


router = APIRouter(tags=["Escenario de demostración"])


class ScenarioAction(BaseModel):
    model_config = ConfigDict(strict=True, extra="ignore")

    type: str
    value: str | None = Field(default=None, max_length=MAX_LONGITUD_COMENTARIO)
    revision: int | None = None
    reviewed: bool | None = None


class ScenarioAsset(BaseModel):
    id: str
    name: str
    type: str
    owner: str
    critical: str
    source: str


def get_service(request: Request) -> ServicioEscenario:
    return request.app.state.scenario


EscenarioService = Annotated[ServicioEscenario, Depends(get_service)]


@router.get("/api/state")
def get_state(request: Request, account: ReadyAccount, service: EscenarioService):
    accounts = request.app.state.accounts
    return {
        **service.consultar(account),
        "account": accounts.profile(account),
        "securityLog": accounts.security_log(account),
    }


@router.get("/api/v1/scenario/assets", response_model=list[ScenarioAsset])
def get_inventory(account: ReadyAccount, service: EscenarioService):
    return service.inventario


async def parse_action(request: Request) -> ScenarioAction:
    body = await read_body(request, "application/json")
    try:
        return ScenarioAction.model_validate_json(body)
    except ValidationError as error:
        raise RequestError(400, "Cuerpo de solicitud inválido") from error


@router.post("/api/action", dependencies=[Depends(require_origin)], openapi_extra={
    "requestBody": {"required": True, "content": {"application/json": {"schema": ScenarioAction.model_json_schema()}}},
})
async def submit_action(
    # Primero el cuerpo: la cuenta se lee cuando la petición ya llegó completa (ver rutas/cuenta.py).
    action: Annotated[ScenarioAction, Depends(parse_action)],
    account: ReadyAccount,
    service: EscenarioService,
):
    command = AccionEscenario(
        tipo=action.type, valor=action.value, revision=action.revision, revisada=action.reviewed is True,
    )
    return await run_in_threadpool(service.ejecutar, account, command)


@router.get("/api/v1/core/exposicion", tags=["PACIFICS Core"])
def get_core_exposure(account: ReadyAccount):
    """Prioridades de PACIFICS Core. Esta consola todavía no tiene Core conectado."""
    return {
        "estado": "sin_configurar",
        "detalle": "PACIFICS Core no está configurado en esta consola.",
        "organizacion": account.organization,
        "prioridades": [],
    }
