import logging
import sqlite3
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from .configuracion import DIRECTORIO_DATOS, DIRECTORIO_PRESENTACION, PUERTO_LOCAL, normalizar_origen_publico
from .dominio.cuentas import (
    CuentaEnConflicto, CuentaInvalida, CuentaNoAutorizada, CuentaNoEncontrada, SesionCerrada,
)
from .dominio.escenario import ActionConflict, ActionForbidden, InvalidAction
from .http.rutas import consola, cuenta, escenario
from .http.solicitudes import RequestError
from .persistencia.cuentas import Accounts
from .persistencia.escenario import RepositorioEscenario
from .persistencia.sqlite import require_schema
from .servicios.escenario import ServicioEscenario


logger = logging.getLogger("pacifics.api")


def create_app(
    db_path: Path,
    *,
    port: int = PUERTO_LOCAL,
    public_origin: str | None = None,
    proxy_hops: int = 0,
) -> FastAPI:
    """Crea la aplicación.

    public_origin: dirección pública de la consola (https://...). Si se indica, se aceptan
    formularios desde ese origen, la cookie de sesión exige HTTPS y se oculta la documentación
    interactiva de la API.
    proxy_hops: cuántos proxies de confianza hay delante (0 en local). Sirve para limitar los
    intentos de inicio de sesión por visitante y no por la dirección del proxy.
    """
    require_schema(db_path)
    if proxy_hops < 0:
        raise ValueError("El número de proxies no puede ser negativo.")
    public_origin = normalizar_origen_publico(public_origin) if public_origin else None
    published = public_origin is not None
    app = FastAPI(
        title="Pacifics",
        version="1.0.0",
        docs_url=None if published else "/docs",
        redoc_url=None if published else "/redoc",
        openapi_url=None if published else "/openapi.json",
    )
    app.state.accounts = Accounts(db_path)
    app.state.scenario = ServicioEscenario(
        RepositorioEscenario(db_path),
        DIRECTORIO_DATOS / "inventario_demostracion.json",
    )
    app.state.origins = {f"http://127.0.0.1:{port}", f"http://localhost:{port}"}
    if port == 80:
        app.state.origins.update({"http://127.0.0.1", "http://localhost"})
    if public_origin:
        app.state.origins.add(public_origin)
    app.state.secure_cookies = bool(public_origin and public_origin.startswith("https://"))
    app.state.proxy_hops = proxy_hops
    plantillas = DIRECTORIO_PRESENTACION / "plantillas"
    app.state.login_template = (plantillas / "inicio_sesion.html").read_text(encoding="utf-8")
    page = (plantillas / consola.CONSOLE_PATH.lstrip("/")).read_text(encoding="utf-8")
    page = page.replace('<meta name="viewport"', '<meta name="pacifics-access" content="session"><meta name="viewport"', 1)
    before, opening, after = page.partition("<!-- console-account -->")
    _, closing, after = after.partition("<!-- /console-account -->")
    if not opening or not closing:
        raise ValueError("La plantilla de la consola requiere los marcadores de cuenta.")
    app.state.console_template = (before, after)

    @app.middleware("http")
    async def response_headers(request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        if request.app.state.secure_cookies:
            response.headers["Strict-Transport-Security"] = "max-age=31536000"
        if request.url.path not in consola.CONSOLE_ASSETS:
            response.headers["Cache-Control"] = "no-store"
        return response

    @app.get("/api/health", tags=["Operación"])
    def health():
        return {"status": "ok"}

    @app.exception_handler(RequestError)
    async def request_error(request: Request, error: RequestError):
        return JSONResponse({"error": str(error)}, status_code=error.status)

    domain_errors = {
        InvalidAction: 400, ActionForbidden: 403, ActionConflict: 409,
        CuentaInvalida: 400, CuentaNoAutorizada: 403, CuentaNoEncontrada: 404, CuentaEnConflicto: 409,
        SesionCerrada: 401,
    }

    async def domain_error(request: Request, error: Exception):
        return JSONResponse({"error": str(error)}, status_code=domain_errors[type(error)])

    for error_type in domain_errors:
        app.add_exception_handler(error_type, domain_error)

    @app.exception_handler(sqlite3.Error)
    async def database_error(request: Request, error: sqlite3.Error):
        logger.error("Database error at %s", request.url.path, exc_info=error)
        return JSONResponse({"error": "Consola no disponible"}, status_code=503)

    for router in (consola.router, escenario.router, cuenta.router):
        app.include_router(router)
    return app
