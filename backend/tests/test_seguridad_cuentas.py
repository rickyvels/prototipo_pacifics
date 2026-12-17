"""Segundo factor, contraseña temporal, gestión de usuarios y registro de seguridad."""

import json
import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from urllib.parse import urlencode

from fastapi.testclient import TestClient

from api_pacifics.aplicacion import create_app
from api_pacifics.dominio import segundo_factor
from api_pacifics.dominio.cuentas import FACTOR_ATTEMPTS
from api_pacifics.persistencia.sqlite import migrate


class SegundoFactorTest(unittest.TestCase):
    def test_rfc_6238_vector(self):
        # RFC 6238, apéndice B: clave ASCII "12345678901234567890", T = 59 s → 94287082 (8 cifras).
        secreto = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"
        self.assertEqual(segundo_factor.codigo(secreto, segundo_factor.paso_actual(59)), "287082")
        paso = segundo_factor.verificar(secreto, "287 082", 0, ahora=59)
        self.assertEqual(paso, 1)
        self.assertIsNone(segundo_factor.verificar(secreto, "287082", paso, ahora=59), "no se reutiliza")
        self.assertIsNone(segundo_factor.verificar(secreto, "28708a", 0, ahora=59))

    def test_recovery_codes_are_unique_and_tolerant_to_format(self):
        codes = segundo_factor.nuevos_codigos_recuperacion()
        self.assertEqual(len(set(codes)), segundo_factor.CODIGOS_RECUPERACION)
        code = codes[0]
        self.assertEqual(segundo_factor.normalizar_recuperacion(code.upper().replace("-", " ")), code)
        self.assertIsNone(segundo_factor.normalizar_recuperacion("0000000000"))

    def test_setup_uri_names_the_issuer(self):
        uri = segundo_factor.uri_configuracion("ABC", "ana@example.test")
        self.assertTrue(uri.startswith("otpauth://totp/Pacifics%3Aana%40example.test?secret=ABC&issuer=Pacifics"))


class CuentasTest(unittest.TestCase):
    password = "only a temporary test password"

    def setUp(self):
        directory = self.enterContext(tempfile.TemporaryDirectory())
        self.db = Path(directory) / "test.sqlite3"
        migrate(self.db)
        self.base_url = "http://127.0.0.1:8000"
        self.app = create_app(self.db)
        self.accounts = self.app.state.accounts
        for email, organization, role in (
            ("admin@example.test", "andina", "admin"),
            ("viewer@example.test", "andina", "viewer"),
            ("other@example.test", "other", "admin"),
        ):
            self.accounts.create(email, organization, role, self.password)

    def request(self, method, path, status=200, *, cookie=None, payload=None, form=None):
        headers = {"Origin": self.base_url} if method == "POST" else {}
        body = None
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
        self.assertEqual(response.status_code, status, response.content)
        if response.headers.get("Content-Type", "").startswith("application/json"):
            return response, response.json()
        return response, response.content

    def login(self, email, password=None, code="", status=303):
        form = {"email": email, "password": password or self.password}
        if code:
            form["code"] = code
        response, body = self.request("POST", "/login", status, form=form)
        if status == 303:
            return response.headers["Set-Cookie"].split(";")[0]
        return body

    def enable_two_factor(self, cookie):
        _, setup = self.request("POST", "/api/cuenta/segundo-factor/iniciar", cookie=cookie,
                                payload={"password": self.password})
        self.assertTrue(setup["uri"].startswith("otpauth://totp/"))
        step = segundo_factor.paso_actual()
        _, confirmed = self.request("POST", "/api/cuenta/segundo-factor/confirmar", cookie=cookie,
                                    payload={"code": segundo_factor.codigo(setup["secret"], step)})
        return setup["secret"], step, confirmed["recoveryCodes"]

    def test_login_requires_second_factor_once_enabled(self):
        cookie = self.login("admin@example.test")
        secret, step, recovery = self.enable_two_factor(cookie)
        self.assertEqual(len(recovery), 10)
        _, profile = self.request("GET", "/api/cuenta", cookie=cookie)
        self.assertTrue(profile["twoFactor"])
        self.assertEqual(profile["recoveryCodesLeft"], 10)

        page = self.login("admin@example.test", status=401)
        self.assertIn("segundo factor".encode(), page)
        self.assertIn(b'<details class="second-factor" open>', page)
        self.assertIn(b'value="admin@example.test"', page)
        self.assertIn("Código incorrecto".encode(), self.login("admin@example.test", code="000000", status=401))

        next_code = segundo_factor.codigo(secret, step + 1)
        self.login("admin@example.test", code=next_code)
        self.assertIn("Código incorrecto".encode(), self.login("admin@example.test", code=next_code, status=401),
                      "un código temporal no se acepta dos veces")

        self.login("admin@example.test", code=recovery[0].upper())
        self.login("admin@example.test", code=recovery[0], status=401)
        _, log = self.request("GET", "/api/state", cookie=cookie)
        events = [entry["event"] for entry in log["securityLog"]]
        self.assertIn("TWO_FACTOR_ENABLED", events)
        self.assertIn("RECOVERY_CODE_USED", events)

    def test_second_factor_attempts_are_limited_per_account(self):
        cookie = self.login("admin@example.test")
        self.enable_two_factor(cookie)
        for attempt in range(FACTOR_ATTEMPTS):
            result, _ = self.accounts.sign_in("admin@example.test", self.password, f"10.0.0.{attempt}", None, "000000")
            self.assertEqual(result, "invalid-code")
        result, _ = self.accounts.sign_in("admin@example.test", self.password, "10.0.1.1", None, "000000")
        self.assertEqual(result, "factor-limited")

    def test_disable_and_server_reset_of_second_factor(self):
        cookie = self.login("admin@example.test")
        secret, step, recovery = self.enable_two_factor(cookie)
        self.request("POST", "/api/cuenta/segundo-factor/desactivar", 400, cookie=cookie,
                     payload={"password": self.password, "code": "000000"})
        self.request("POST", "/api/cuenta/segundo-factor/desactivar", cookie=cookie,
                     payload={"password": self.password, "code": recovery[1]})
        self.login("admin@example.test")

        cookie = self.login("admin@example.test")
        self.enable_two_factor(cookie)
        self.accounts.reset_two_factor(None, "admin@example.test")
        self.request("GET", "/api/cuenta", 401, cookie=cookie)
        self.login("admin@example.test")

    def test_invited_user_must_replace_the_temporary_password(self):
        admin = self.login("admin@example.test")
        _, created = self.request("POST", "/api/organizacion/usuarios", cookie=admin,
                                  payload={"email": " Nueva@Example.test ", "role": "analyst"})
        temporary = created["temporaryPassword"]
        self.request("POST", "/api/organizacion/usuarios", 409, cookie=admin,
                     payload={"email": "nueva@example.test", "role": "viewer"})

        cookie = self.login("nueva@example.test", temporary)
        _, profile = self.request("GET", "/api/cuenta", cookie=cookie)
        self.assertTrue(profile["mustChangePassword"])
        self.request("GET", "/api/state", 403, cookie=cookie)
        self.request("POST", "/api/action", 403, cookie=cookie, payload={"type": "import", "value": "AWS"})
        self.request("POST", "/api/cuenta/contrasena", 400, cookie=cookie,
                     payload={"current": temporary, "new": "corta"})
        self.request("POST", "/api/cuenta/contrasena", 400, cookie=cookie,
                     payload={"current": "no es la actual 123", "new": "una contraseña nueva y larga"})
        self.request("POST", "/api/cuenta/contrasena", cookie=cookie,
                     payload={"current": temporary, "new": "una contraseña nueva y larga"})
        _, state = self.request("GET", "/api/state", cookie=cookie)
        self.assertEqual(state["account"]["role"], "analyst")
        self.login("nueva@example.test", temporary, status=401)

    def test_password_change_closes_other_sessions(self):
        first = self.login("viewer@example.test")
        second = self.login("viewer@example.test")
        self.request("POST", "/api/cuenta/contrasena", cookie=first,
                     payload={"current": self.password, "new": "otra contraseña de prueba larga"})
        self.request("GET", "/api/state", cookie=first)
        self.request("GET", "/api/state", 401, cookie=second)

    def test_only_admins_manage_users_of_their_own_organization(self):
        admin = self.login("admin@example.test")
        viewer = self.login("viewer@example.test")
        self.request("GET", "/api/organizacion/usuarios", 403, cookie=viewer)
        self.request("POST", "/api/organizacion/usuarios", 403, cookie=viewer,
                     payload={"email": "x@example.test", "role": "admin"})
        _, users = self.request("GET", "/api/organizacion/usuarios", cookie=admin)
        self.assertEqual([user["email"] for user in users], ["admin@example.test", "viewer@example.test"])
        self.request("POST", "/api/organizacion/usuarios/rol", 404, cookie=admin,
                     payload={"email": "other@example.test", "role": "viewer"})
        self.request("POST", "/api/organizacion/usuarios/estado", 403, cookie=admin,
                     payload={"email": "admin@example.test", "active": False})
        self.request("POST", "/api/organizacion/usuarios/rol", 400, cookie=admin,
                     payload={"email": "viewer@example.test", "role": "owner"})

        self.request("POST", "/api/organizacion/usuarios/rol", cookie=admin,
                     payload={"email": "viewer@example.test", "role": "admin"})
        self.request("POST", "/api/organizacion/usuarios/estado", cookie=admin,
                     payload={"email": "viewer@example.test", "active": False})
        self.request("GET", "/api/state", 401, cookie=viewer)
        self.login("viewer@example.test", status=401)

        _, reset = self.request("POST", "/api/organizacion/usuarios/restablecer-contrasena", cookie=admin,
                                payload={"email": "viewer@example.test"})
        self.request("POST", "/api/organizacion/usuarios/estado", cookie=admin,
                     payload={"email": "viewer@example.test", "active": True})
        promoted = self.login("viewer@example.test", reset["temporaryPassword"])
        self.request("POST", "/api/cuenta/contrasena", cookie=promoted,
                     payload={"current": reset["temporaryPassword"], "new": "contraseña definitiva larga"})
        # Con dos administradores, uno puede quitarle el rol al otro, pero no dejar la organización sin ninguno.
        self.request("POST", "/api/organizacion/usuarios/rol", cookie=promoted,
                     payload={"email": "admin@example.test", "role": "analyst"})
        self.request("POST", "/api/organizacion/usuarios/estado", cookie=promoted,
                     payload={"email": "admin@example.test", "active": False})

        _, log = self.request("GET", "/api/state", cookie=promoted)
        events = {entry["event"] for entry in log["securityLog"]}
        self.assertTrue({"USER_ROLE_CHANGED", "USER_DISABLED", "USER_PASSWORD_RESET"} <= events)

    def test_viewer_only_sees_own_security_events(self):
        self.login("admin@example.test")
        viewer = self.login("viewer@example.test")
        _, state = self.request("GET", "/api/state", cookie=viewer)
        self.assertEqual({entry["actor"] for entry in state["securityLog"]}, {"viewer@example.test"})

    def test_core_endpoint_reports_that_core_is_not_configured(self):
        cookie = self.login("viewer@example.test")
        _, core = self.request("GET", "/api/v1/core/exposicion", cookie=cookie)
        self.assertEqual(core["estado"], "sin_configurar")
        self.assertEqual(core["prioridades"], [])
        self.request("GET", "/api/v1/core/exposicion", 401)

    def test_new_console_views_require_a_session(self):
        cookie = self.login("viewer@example.test")
        for asset in ("vistas_operacion.js", "vistas_respuesta.js", "vistas_gobernanza.js",
                      "vistas_cuenta.js", "vistas_core.js", "consola_v7.css"):
            self.request("GET", f"/consola/{asset}", 401)
            self.request("GET", f"/consola/{asset}", cookie=cookie)
        _, page = self.request("GET", "/consola_pacifics.html", cookie=cookie)
        self.assertIn(b'src="/consola/vistas_cuenta.js" defer', page)
        self.assertIn(b"Cerrar sesi\xc3\xb3n", page)

    def test_schema_5_keeps_accounts_active_without_second_factor(self):
        with closing(sqlite3.connect(self.db)) as db:
            rows = db.execute("SELECT active, must_change_password, totp_secret FROM console_accounts").fetchall()
        self.assertEqual(set(rows), {(1, 0, None)})


if __name__ == "__main__":
    unittest.main()
