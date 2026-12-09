import logging
import sqlite3
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from .configuracion import DIRECTORIO_DATOS, DIRECTORIO_PRESENTACION, PUERTO_LOCAL
from .dominio.escenario import ActionConflict, ActionForbidden, InvalidAction
from .http.rutas import consola, escenario
from .http.solicitudes import RequestError
from .persistencia.cuentas import Accounts
from .persistencia.escenario import RepositorioEscenario
from .persistencia.sqlite import require_schema
from .servicios.escenario import ServicioEscenario


logger = logging.getLogger("pacifics.api")


def create_app(db_path: Path, *, port: int = PUERTO_LOCAL) -> FastAPI:
    require_schema(db_path)
    app = FastAPI(title="Pacifics", version="1.0.0")
    app.state.accounts = Accounts(db_path)
    app.state.scenario = ServicioEscenario(
        RepositorioEscenario(db_path),
        DIRECTORIO_DATOS / "inventario_demostracion.json",
    )
    app.state.origins = {f"http://127.0.0.1:{port}", f"http://localhost:{port}"}
    if port == 80:
        app.state.origins.update({"http://127.0.0.1", "http://localhost"})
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
        if request.url.path not in consola.CONSOLE_ASSETS:
            response.headers["Cache-Control"] = "no-store"
        return response

    @app.get("/api/health", tags=["Operación"])
    def health():
        return {"status": "ok"}

    @app.exception_handler(RequestError)
    async def request_error(request: Request, error: RequestError):
        return JSONResponse({"error": str(error)}, status_code=error.status)

    domain_errors = {InvalidAction: 400, ActionForbidden: 403, ActionConflict: 409}

    async def domain_error(request: Request, error: Exception):
        return JSONResponse({"error": str(error)}, status_code=domain_errors[type(error)])

    for error_type in domain_errors:
        app.add_exception_handler(error_type, domain_error)

    @app.exception_handler(sqlite3.Error)
    async def database_error(request: Request, error: sqlite3.Error):
        logger.error("Database error at %s", request.url.path, exc_info=error)
        return JSONResponse({"error": "Consola no disponible"}, status_code=503)

    for router in (consola.router, escenario.router):
        app.include_router(router)
    return app
