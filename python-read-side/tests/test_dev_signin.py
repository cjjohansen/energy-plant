"""Development sign-in: the panel on /docs, POST /dev/token, and the user-jwts key the read side reads itself.

A temporary C# project and user secrets folder stand in for app/src and %APPDATA%, so the tests do not read the
machine's real `dotnet user-jwts` key.
"""

import base64
import json
from pathlib import Path

import jwt
import pytest
from fastapi.testclient import TestClient

from conftest import FakeStore
from strandvig_read import user_jwts
from strandvig_read.app import create_app
from strandvig_read.dev_signin import JONAS, METTE, SOFIE
from strandvig_read.settings import Settings

KEY = b"0123456789abcdef0123456789abcdef"
SECRETS_ID = "test-strandvig"
AUDIENCE = "http://localhost:5080"


def _project(tmp_path: Path, with_key: bool = True, flat: bool = True) -> tuple[Path, dict[str, str]]:
    src = tmp_path / "app" / "src"
    src.mkdir(parents=True)
    project = src / "StrandvigIntegration.csproj"
    project.write_text(f"<Project><PropertyGroup><UserSecretsId>{SECRETS_ID}</UserSecretsId></PropertyGroup></Project>")
    (src / "appsettings.UserJwts.json").write_text(json.dumps(
        {"Authentication": {"Schemes": {"Bearer": {"ValidAudiences": [AUDIENCE], "ValidIssuer": "dotnet-user-jwts"}}}}))
    appdata = tmp_path / "appdata"
    if with_key:
        secrets = appdata / "Microsoft" / "UserSecrets" / SECRETS_ID / "secrets.json"
        secrets.parent.mkdir(parents=True)
        keys = [{"Id": "1", "Issuer": "dotnet-user-jwts", "Value": base64.b64encode(KEY).decode(), "Length": 32}]
        doc = ({"Authentication:Schemes:Bearer:SigningKeys": keys} if flat
               else {"Authentication": {"Schemes": {"Bearer": {"SigningKeys": keys}}}})
        secrets.write_text(json.dumps(doc))
    return project, {"APPDATA": str(appdata)}


def _dev_client(tmp_path: Path, **kw) -> TestClient:
    project, env = _project(tmp_path, **kw)
    return TestClient(create_app(Settings.from_env(
        {"APP_ENV": "Development", "READ_USER_JWTS_PROJECT": str(project), **env}), FakeStore()))


def _prod_client() -> TestClient:
    return TestClient(create_app(Settings.from_env({"APP_ENV": "Production"}), FakeStore()))


@pytest.mark.parametrize("role,person", [("ot-engineer", METTE), ("maintenance-planner", JONAS),
                                         ("asset-manager", SOFIE)])
def test_the_token_is_one_the_csharp_app_accepts(tmp_path, role, person):
    answer = _dev_client(tmp_path).post("/dev/token", json={"role": role})
    assert answer.status_code == 200
    body = answer.json()
    claims = jwt.decode(body["token"], KEY, algorithms=["HS256"], issuer="dotnet-user-jwts", audience=AUDIENCE)
    assert claims["sub"] == person.id == body["user"]
    assert claims["roles"] == [role] == body["roles"]
    assert claims["exp"] > claims["iat"]


def test_the_read_side_accepts_the_token_with_no_environment_keys(tmp_path):
    client = _dev_client(tmp_path)
    token = client.post("/dev/token", json={"role": "ot-engineer"}).json()["token"]
    assert client.get("/signal-mapping/tags", headers={"Authorization": f"Bearer {token}"}).status_code == 200
    assert client.get("/signal-mapping/tags", headers={"Authorization": "Bearer nonsense"}).status_code == 401


def test_all_three_roles(tmp_path):
    client = _dev_client(tmp_path)
    body = client.post("/dev/token", json={"role": "all"}).json()
    assert set(body["roles"]) == {"ot-engineer", "maintenance-planner", "asset-manager"}
    assert body["user"] == METTE.id
    auth = {"Authorization": f"Bearer {body['token']}"}
    assert client.get("/signal-mapping/tags", headers=auth).status_code == 200


def test_an_unknown_role_is_422(tmp_path):
    assert _dev_client(tmp_path).post("/dev/token", json={"role": "admin"}).status_code == 422


def test_no_key_yet_says_so_and_names_the_command(tmp_path):
    answer = _dev_client(tmp_path, with_key=False).post("/dev/token", json={"role": "ot-engineer"})
    assert answer.status_code == 409
    assert "No user-jwts key yet" in answer.json()["detail"]
    assert user_jwts.CREATE_KEY_COMMAND in answer.json()["detail"]


def test_nested_user_secrets_work_too(tmp_path):
    project, env = _project(tmp_path, flat=False)
    found = user_jwts.load(project, env)
    assert [k.value for k in found.keys] == [KEY]
    assert (found.issuer, found.audiences) == ("dotnet-user-jwts", [AUDIENCE])


def test_production_has_no_token_endpoint_and_no_panel():
    client = _prod_client()
    assert client.post("/dev/token", json={"role": "ot-engineer"}).status_code == 404
    page = client.get("/docs")
    assert page.status_code == 200
    assert "strandvig-signin" not in page.text
    assert "/dev/token" not in client.get("/openapi.json").json()["paths"]


def test_production_reads_no_user_jwts():
    assert Settings.from_env({"APP_ENV": "Production"}).user_jwts_project is None
    assert Settings.from_env({"APP_ENV": "Development"}).user_jwts_project == user_jwts.DEFAULT_PROJECT


def test_development_docs_page_has_the_sign_in_panel(tmp_path):
    client = _dev_client(tmp_path)
    page = client.get("/docs")
    assert page.status_code == 200
    text = page.text
    assert 'id="strandvig-signin"' in text
    for role in ("ot-engineer", "maintenance-planner", "asset-manager", '"all"'):
        assert role in text
    for person in (METTE, JONAS, SOFIE):
        assert person.id in text
    assert 'preauthorizeApiKey("X-Dev-User"' in text
    assert 'preauthorizeApiKey("Bearer"' in text
    assert "Generate token" in text and "navigator.clipboard" in text
    assert '"persistAuthorization": true' in text
    assert "SwaggerUIBundle" in text
    # Opens signed in as everyone, and says so.
    assert 'state = { choice: "all", how: "headers" }' in text and "whenReady(100)" in text
    assert "Demo mode: signed in as everyone. Production needs a token." in text
    # Swagger UI is a top-level const ui on FastAPI's page, not window.ui: the panel must find it either way.
    assert 'typeof ui !== "undefined"' in text
    # The token route stays out of the OpenAPI document, so the served document keeps the C# contract's routes.
    assert "/dev/token" not in client.get("/openapi.json").json()["paths"]


def test_demo_mode_treats_a_call_with_no_sign_in_as_everyone(tmp_path):
    client = _dev_client(tmp_path)
    for path in ("/signal-mapping/tags", "/maintenance/signals", "/maintenance/work-request-rows"):
        assert client.get(path).status_code == 200, path
    # A token that does not validate is still 401, and a role from the headers still counts.
    assert client.get("/signal-mapping/tags", headers={"Authorization": "Bearer nonsense"}).status_code == 401
    planner = {"X-Dev-User": JONAS.id, "X-Dev-Roles": "maintenance-planner"}
    assert client.get("/signal-mapping/tags", headers=planner).status_code == 403


def test_demo_mode_can_be_turned_off_and_has_no_banner_then(tmp_path):
    project, env = _project(tmp_path)
    settings = Settings.from_env({"APP_ENV": "Development", "READ_DEMO_ANONYMOUS": "0",
                                  "READ_USER_JWTS_PROJECT": str(project), **env})
    assert settings.dev_headers and not settings.demo_anonymous
    client = TestClient(create_app(settings, FakeStore()))
    assert client.get("/signal-mapping/tags").status_code == 401
    assert "Demo mode" not in client.get("/docs").text


def test_production_needs_a_token_for_every_call():
    settings = Settings.from_env({"APP_ENV": "Production"})
    assert not settings.demo_anonymous
    client = TestClient(create_app(settings, FakeStore()))
    for path in ("/signal-mapping/tags", "/maintenance/signals", "/maintenance/work-request-rows"):
        assert client.get(path).status_code == 401, path
    dev = {"X-Dev-User": METTE.id, "X-Dev-Roles": "ot-engineer"}
    assert client.get("/signal-mapping/tags", headers=dev).status_code == 401
