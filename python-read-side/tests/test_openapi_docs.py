"""The /docs page (Swagger UI): the security schemes that give it the Authorize button, and the sign-in help.

Development (the development headers on): Bearer, X-Dev-User and X-Dev-Roles, persistAuthorization and the help text.
Production: only Bearer, as the C# contract; no help text.
"""

from fastapi.testclient import TestClient

from conftest import FakeStore
from strandvig_read.app import create_app
from strandvig_read.settings import Settings

DEV_SECURITY = [{"Bearer": []}, {"X-Dev-User": [], "X-Dev-Roles": []}]


def _app(env: dict[str, str]):
    return create_app(Settings.from_env(env), FakeStore())


def _gets(doc):
    return [op for item in doc["paths"].values() for m, op in item.items() if m == "get"]


def test_development_declares_bearer_and_the_two_dev_headers():
    doc = _app({"APP_ENV": "Development"}).openapi()
    schemes = doc["components"]["securitySchemes"]
    assert set(schemes) == {"Bearer", "X-Dev-User", "X-Dev-Roles"}
    assert (schemes["Bearer"]["type"], schemes["Bearer"]["scheme"]) == ("http", "bearer")
    assert schemes["X-Dev-User"] == schemes["X-Dev-User"] | {"type": "apiKey", "in": "header", "name": "X-Dev-User"}
    assert schemes["X-Dev-Roles"] == schemes["X-Dev-Roles"] | {"type": "apiKey", "in": "header", "name": "X-Dev-Roles"}
    gets = _gets(doc)
    assert len(gets) == 45
    assert all(op["security"] == DEV_SECURITY for op in gets)


def test_development_description_says_how_to_sign_in():
    text = _app({"APP_ENV": "Development"}).openapi()["info"]["description"]
    assert "How to sign in" in text
    for role in ("ot-engineer", "maintenance-planner", "asset-manager"):
        assert role in text
    assert "00000000-0000-4000-8000-000000000001" in text
    assert "dotnet user-jwts create --project src --appsettings-file appsettings.UserJwts.json" in text
    assert "--claim 'roles=ot-engineer' -o token" in text
    assert "already signed in" in text and "Generate token" in text and "Use here" in text


def test_development_docs_page_shows_authorize_and_keeps_it():
    client = TestClient(_app({"APP_ENV": "Development"}))
    page = client.get("/docs")
    assert page.status_code == 200
    assert '"persistAuthorization": true' in page.text
    # Swagger UI draws the Authorize button when the document it loads has security schemes.
    assert client.get("/openapi.json").json()["components"]["securitySchemes"]


def test_production_declares_only_bearer_and_no_help():
    app = _app({"APP_ENV": "Production"})
    doc = app.openapi()
    assert set(doc["components"]["securitySchemes"]) == {"Bearer"}
    assert all(op["security"] == [{"Bearer": []}] for op in _gets(doc))
    assert "How to sign in" not in doc["info"]["description"]
    assert "persistAuthorization" not in TestClient(app).get("/docs").text


def test_swagger_dev_headers_sign_in():
    # What Swagger UI sends after Authorize with the two dev headers.
    client = TestClient(_app({"APP_ENV": "Development"}))
    headers = {"X-Dev-User": "00000000-0000-4000-8000-000000000001", "X-Dev-Roles": "ot-engineer"}
    assert client.get("/signal-mapping/tags", headers=headers).status_code == 200
