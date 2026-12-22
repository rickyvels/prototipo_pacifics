import json
import os
import sqlite3
import struct
import subprocess
import sys
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path
from urllib.parse import urlencode

from fastapi.testclient import TestClient

from api_pacifics.aplicacion import create_app
from api_pacifics.configuracion import DIRECTORIO_MIGRACIONES, normalizar_origen_publico
from api_pacifics.dominio.cuentas import LOGIN_ATTEMPTS
from api_pacifics.dominio.escenario import AccionEscenario, apply_action
from api_pacifics.persistencia.cuentas import Accounts
from api_pacifics.persistencia.escenario import RepositorioEscenario
from api_pacifics.persistencia.sqlite import SCHEMA_VERSION, migrate, require_schema


class MigrationTest(unittest.TestCase):
    def test_runtime_checks_schema_without_creating_database(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "demo.sqlite3"
            with self.assertRaisesRegex(ValueError, "migrate"):
                require_schema(path)
            self.assertFalse(path.exists())
            migrate(path)
            require_schema(path)

    def test_upgrade_preserves_an_existing_account(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "demo.sqlite3"
            password = "temporary migration test password"
            with closing(sqlite3.connect(path)) as connection:
                connection.executescript((DIRECTORIO_MIGRACIONES / "004_esquema_base.sql").read_text(encoding="utf-8"))
                connection.execute("PRAGMA user_version = 1")
            accounts = Accounts(path)
            accounts.create("legacy@example.test", "andina", "admin", password)
            with self.assertRaisesRegex(ValueError, "migrate"):
                require_schema(path)
            self.assertEqual(migrate(path), SCHEMA_VERSION)
            self.assertEqual(migrate(path), SCHEMA_VERSION)
            require_schema(path)
            result, token = accounts.sign_in("legacy@example.test", password, "127.0.0.1")
            self.assertEqual(result, "ok")
            self.assertEqual(accounts.session(token).organization, "andina")

    def test_upgrade_preserves_previous_local_tables(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "demo.sqlite3"
            with closing(sqlite3.connect(path)) as db, db:
                db.executescript((DIRECTORIO_MIGRACIONES / "004_esquema_base.sql").read_text(encoding="utf-8"))
                db.execute("PRAGMA user_version = 3")
                db.execute("CREATE TABLE ingesta_historica (detalle TEXT)")
                db.execute("INSERT INTO ingesta_historica VALUES ('registro previo')")
            self.assertEqual(migrate(path), SCHEMA_VERSION)
            with closing(sqlite3.connect(path)) as db:
                self.assertEqual(db.execute("SELECT detalle FROM ingesta_historica").fetchone(), ("registro previo",))


class ConsoleTest(unittest.TestCase):
    def setUp(self):
        directory = self.enterContext(tempfile.TemporaryDirectory())
        self.db = Path(directory) / "test.sqlite3"
        migrate(self.db)
        self.base_url = "http://127.0.0.1:8000"
        self.app = create_app(self.db)
        self.password = "only a temporary test password"
        for email, organization, role in (
            ("admin@example.test", "andina", "admin"),
            ("analyst@example.test", "andina", "analyst"),
            ("viewer@example.test", "andina", "viewer"),
            ("other@example.test", "other", "admin"),
        ):
            self.app.state.accounts.create(email, organization, role, self.password)

    def request(self, method, path, status=200, *, cookie=None, payload=None, form=None, origin=True):
        headers = {}
        body = None
        if method == "POST" and origin:
            headers["Origin"] = self.base_url
        if cookie:
            headers["Cookie"] = cookie
        if payload is not None:
            headers["Content-Type"] = "application/json"
            body = json.dumps(payload)
        if form is not None:
            headers["Content-Type"] = "application/x-www-form-urlencoded"
            body = urlencode(form)
        with TestClient(self.app, base_url=self.base_url, follow_redirects=False) as client:
            response = client.request(method, path, content=body, headers=headers)
        data = response.content
        if isinstance(status, tuple):
            self.assertIn(response.status_code, status, data)
        else:
            self.assertEqual(response.status_code, status, data)
        if response.headers.get("Content-Type", "").startswith("application/json"):
            data = json.loads(data)
        return response, data

    def login(self, name, status=303):
        response, _ = self.request("POST", "/login", status, form={
            "email": f"{name}@example.test", "password": self.password,
        })
        return response

    def cookie(self, name):
        response = self.login(name)
        self.assertEqual(response.headers.get("Location"), "/consola_pacifics.html#view=command")
        cookie = response.headers.get("Set-Cookie")
        self.assertIn("HttpOnly", cookie)
        self.assertIn("samesite=strict", cookie.lower())
        return cookie.split(";")[0]

    def action(self, cookie, name, status=200, **fields):
        return self.request("POST", "/api/action", status, cookie=cookie,
                            payload={"type": name, **fields})[1]

    def test_access_and_login_limit(self):
        response, _ = self.request("GET", "/", 303)
        self.assertEqual(response.headers.get("Location"), "/login")
        for public_path in ("/index.html", "/registro.html", "/caso-php.html", "/plataforma.html", "/assets/js/app-demo.js"):
            self.request("GET", public_path, 404)
        _, login_page = self.request("GET", "/login")
        self.assertIn(b'href="/acceso_consola.css"', login_page)
        self.assertIn(b'src="/inicio_sesion.js" defer', login_page)
        self.assertNotIn(b"<script>", login_page)
        self.assertNotIn(b"plataforma.html", login_page)
        self.assertIn(b'rel="icon" type="image/png" href="/marca_pacifics.png"', login_page)
        self.request("GET", "/acceso_consola.css")
        response, _ = self.request("GET", "/inicio_sesion.js")
        self.assertEqual(response.headers.get("Content-Type"), "text/javascript; charset=utf-8")
        self.request("GET", "/espacio_consola.css")
        response, logo = self.request("GET", "/marca_pacifics.png")
        self.assertEqual(response.headers.get("Content-Type"), "image/png")
        self.assertTrue(logo.startswith(b"\x89PNG"))
        width, height = struct.unpack(">II", logo[16:24])
        self.assertEqual(width, height, "El logo de la consola debe ser cuadrado")
        self.request("GET", "/api/health")
        self.request("GET", "/sever.py", 404)
        self.request("GET", "/datos/inventario_demostracion.json", 404)
        self.request("GET", "/presentacion/plantillas/consola_pacifics.html", 404)
        self.request("GET", "/qualys-ejemplo.csv", 404)
        self.request("GET", "/api/qualys", 404)
        response, _ = self.request("GET", "/consola_pacifics.html", 303)
        self.assertEqual(response.headers.get("Location"), "/login")
        self.request("GET", "/api/state", 401)
        self.action(None, "reset", 401)
        animation = "/consola/animaciones/transiciones.js"
        globe_map = "/consola/imagenes/mapa_globo.png"
        self.request("GET", animation, 401)
        self.request("GET", globe_map, 401)
        admin = self.cookie("admin")
        response, page = self.request("GET", "/consola_pacifics.html", cookie=admin)
        self.assertIn(b'name="pacifics-access"', page)
        self.assertIn(b'rel="icon" type="image/png" href="/marca_pacifics.png"', page)
        self.assertIn(b'href="/espacio_consola.css"', page)
        self.assertIn(f'src="{animation}" defer'.encode(), page)
        self.assertNotIn(b"<script>", page)
        self.assertNotIn(b"<style>", page)
        response, script = self.request("GET", animation, cookie=admin)
        self.assertEqual(response.headers.get("Content-Type"), "text/javascript; charset=utf-8")
        self.assertEqual(response.headers.get("Cache-Control"), "private, no-cache")
        self.assertIn(b"function v3MotionAfterPage(", script)
        response, texture = self.request("GET", globe_map, cookie=admin)
        self.assertEqual(response.headers.get("Content-Type"), "image/png")
        self.assertTrue(texture.startswith(b"\x89PNG"))
        self.assertIn(b"admin@example.test", page)
        self.assertNotIn(b"Primeros pasos con Qualys", page)
        for retired in ("API y estado", "Roadmap", "Sitio público"):
            self.assertNotIn(retired.encode("utf-8"), page)
        self.request("GET", "/", cookie=admin)
        self.request("GET", "/PACIFICS_v6_.html", cookie=admin)
        response, _ = self.request("GET", "/login", 303, cookie=admin)
        self.assertEqual(response.headers.get("Location"), "/consola_pacifics.html#view=command")
        self.assertEqual(response.headers.get("Cache-Control"), "no-store")
        self.request("POST", "/api/action", 403, cookie=admin, payload={"type": "reset"}, origin=False)
        self.request("POST", "/logout", 303, cookie=admin)
        self.request("GET", "/api/state", 401, cookie=admin)
        for _ in range(LOGIN_ATTEMPTS):
            self.login("unknown", 401)
        self.assertIsNotNone(self.login("admin", 429).headers.get("Retry-After"))

    def test_sign_in_rotates_only_after_success(self):
        previous = self.cookie("analyst")
        form = {"email": "analyst@example.test", "password": "wrong"}
        self.request("POST", "/login", 401, cookie=previous, form=form)
        self.request("GET", "/api/state", cookie=previous)
        form["password"] = self.password
        response, _ = self.request("POST", "/login", 303, cookie=previous, form=form)
        active = response.headers["Set-Cookie"].split(";", 1)[0]
        self.assertNotEqual(active, previous)
        self.request("GET", "/api/state", 401, cookie=previous)
        self.request("GET", "/api/state", cookie=active)

    def test_organization_and_decision_permissions(self):
        admin, analyst, viewer, other = [self.cookie(name) for name in ("admin", "analyst", "viewer", "other")]
        inventory = "/api/v1/scenario/assets"
        self.request("GET", inventory, 401)
        _, assets = self.request("GET", inventory, cookie=viewer)
        self.assertEqual(len(assets), 7)
        self.assertEqual(self.request("GET", "/api/state", cookie=viewer)[1]["inventory"], assets)
        spec = self.request("GET", "/openapi.json")[1]
        self.assertEqual(spec["paths"][inventory]["get"]["security"], [{"APIKeyCookie": []}])
        self.action(admin, "approve", 400, revision="1", reviewed=True)
        self.action(viewer, "import", 403, value="AWS")
        self.action(analyst, "approve", 403, revision=1, reviewed=True)
        self.action(analyst, "verify", 409, revision=1)
        self.action(admin, "approve", 400, revision=1)
        self.action(admin, "request-evidence", revision=1, value="Clarify the sample")
        self.action(admin, "approve", 409, revision=1, reviewed=True)
        self.action(admin, "reopen", revision=1)
        self.action(admin, "approve", revision=1, reviewed=True)
        self.action(admin, "refresh-evidence", revision=1)
        self.action(analyst, "verify", 409, revision=1)
        approved = self.action(admin, "approve", revision=2, reviewed=True)
        self.assertEqual(approved["decision"]["history"][0]["actor"], "admin@example.test")
        self.assertTrue(self.request("GET", "/api/state", cookie=viewer)[1]["approved"])
        self.action(analyst, "import", value="AWS", organization="other")
        other_state = self.request("GET", "/api/state?organization=andina", cookie=other)[1]
        self.assertFalse(other_state["approved"])
        self.assertEqual(other_state["imports"], [])

        def verify():
            response, _ = self.request("POST", "/api/action", (200, 409), cookie=analyst,
                                       payload={"type": "verify", "revision": 2})
            return response.status_code

        with ThreadPoolExecutor(2) as workers:
            self.assertEqual(sorted(workers.map(lambda _: verify(), range(2))), [200, 409])
        self.assertTrue(self.request("GET", "/api/state", cookie=analyst)[1]["verified"])
        self.action(admin, "reset")
        with closing(sqlite3.connect(self.db)) as connection:
            actor = connection.execute("SELECT actor FROM console_audit WHERE action='verify'").fetchone()
        self.assertEqual(actor, ("analyst@example.test",))


class RepositorioEscenarioTest(unittest.TestCase):
    def test_query_does_not_write_and_failed_audit_rolls_back(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "test.sqlite3"
            migrate(path)
            repositorio = RepositorioEscenario(path)
            self.assertEqual(repositorio.leer("andina")["imports"], [])
            with closing(sqlite3.connect(path)) as db, db:
                self.assertEqual(db.execute("SELECT count(*) FROM organization_state").fetchone()[0], 0)
                db.execute("""
                    CREATE TRIGGER impedir_auditoria BEFORE INSERT ON console_audit
                    BEGIN
                        SELECT RAISE(ABORT, 'auditoria no disponible');
                    END
                """)
            actor = "analyst@example.test"
            comando = AccionEscenario(tipo="import", valor="AWS")
            with self.assertRaises(sqlite3.IntegrityError):
                repositorio.actualizar("andina", actor, comando.tipo, lambda estado: apply_action(estado, comando, actor))
            with closing(sqlite3.connect(path)) as db:
                self.assertEqual(db.execute("SELECT count(*) FROM organization_state").fetchone()[0], 0)
                self.assertEqual(db.execute("SELECT count(*) FROM console_audit").fetchone()[0], 0)


class PublicacionTest(unittest.TestCase):
    """La consola publicada detrás de un proxy que termina HTTPS (Render, Railway, Fly.io…)."""

    ORIGEN = "https://consola.example.com"

    def setUp(self):
        directory = self.enterContext(tempfile.TemporaryDirectory())
        self.db = Path(directory) / "test.sqlite3"
        migrate(self.db)
        self.app = create_app(self.db, port=10000, public_origin=self.ORIGEN, proxy_hops=1)
        self.password = "only a temporary test password"
        self.app.state.accounts.create("admin@example.test", "andina", "admin", self.password)
        # El proxy recibe HTTPS y reenvía la petición por HTTP conservando el Host.
        self.client = self.enterContext(
            TestClient(self.app, base_url="http://consola.example.com", follow_redirects=False)
        )

    def login(self, origin=ORIGEN, forwarded="203.0.113.10", password=None):
        return self.client.post("/login", content=urlencode({
            "email": "admin@example.test", "password": password or self.password,
        }), headers={
            "Origin": origin,
            "Content-Type": "application/x-www-form-urlencoded",
            "X-Forwarded-For": forwarded,
        })

    def test_login_through_https_proxy(self):
        response = self.login()
        self.assertEqual(response.status_code, 303, response.text)
        self.assertEqual(response.headers["Location"], "/consola_pacifics.html#view=command")
        cookie = response.headers["Set-Cookie"]
        self.assertIn("Secure", cookie)
        self.assertIn("HttpOnly", cookie)
        self.assertEqual(response.headers.get("Strict-Transport-Security"), "max-age=31536000")
        session = cookie.split(";")[0]
        state = self.client.get("/api/state", headers={"Cookie": session})
        self.assertEqual(state.status_code, 200, state.text)
        for path in ("/docs", "/redoc", "/openapi.json"):
            self.assertEqual(self.client.get(path).status_code, 404, path)
        logout = self.client.post("/logout", headers={"Origin": self.ORIGEN, "Cookie": session})
        self.assertEqual(logout.status_code, 303)
        self.assertIn("Secure", logout.headers["Set-Cookie"])
        self.assertEqual(self.client.get("/api/state", headers={"Cookie": session}).status_code, 401)

    def test_rejects_other_origins(self):
        for origin in ("https://evil.example", "http://consola.example.com", "http://127.0.0.1:10000", "null"):
            self.assertEqual(self.login(origin=origin).status_code, 403, origin)

    def test_login_limit_counts_each_visitor(self):
        for _ in range(LOGIN_ATTEMPTS):
            self.assertEqual(self.login(forwarded="198.51.100.7", password="wrong password here").status_code, 401)
        self.assertEqual(self.login(forwarded="198.51.100.7").status_code, 429)
        # Las entradas que escribe el visitante a la izquierda no cambian su dirección.
        self.assertEqual(self.login(forwarded="10.0.0.1, 198.51.100.7").status_code, 429)
        self.assertEqual(self.login(forwarded="198.51.100.8").status_code, 303)

    def test_local_mode_keeps_api_docs(self):
        local = create_app(self.db)
        with TestClient(local, base_url="http://127.0.0.1:8000") as client:
            self.assertEqual(client.get("/openapi.json").status_code, 200)
            self.assertNotIn("Strict-Transport-Security", client.get("/login").headers)

    def test_public_origin_must_be_https(self):
        self.assertEqual(normalizar_origen_publico("https://CONSOLA.example.com/"), "https://consola.example.com")
        self.assertEqual(normalizar_origen_publico("http://localhost:8001"), "http://localhost:8001")
        for invalid in ("http://consola.example.com", "https://consola.example.com/consola", "consola.example.com",
                        "https://user:secret@consola.example.com", "ftp://consola.example.com"):
            with self.assertRaises(ValueError, msg=invalid):
                normalizar_origen_publico(invalid)
        with self.assertRaises(ValueError):
            create_app(self.db, proxy_hops=-1)

    def test_server_refuses_public_interface_without_origin(self):
        result = subprocess.run(
            [sys.executable, "sever.py", "--host", "0.0.0.0", "--db", str(self.db)],
            cwd=Path(__file__).resolve().parents[1], capture_output=True, text=True, timeout=60,
            env={**os.environ, "PACIFICS_PUBLIC_ORIGIN": ""},
        )
        self.assertEqual(result.returncode, 2, result.stderr)
        self.assertIn("--public-origin", result.stderr)
