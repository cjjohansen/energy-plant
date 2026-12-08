"""Sign-in: the development headers and HS256 bearer tokens, with the C# app's 401 and 403 texts."""

import base64
import time

import jwt
from fastapi.testclient import TestClient

from conftest import OT_ENGINEER, FakeStore
from strandvig_read.app import create_app
from strandvig_read.settings import Settings

KEY = b"0123456789abcdef0123456789abcdef"


def _client(**settings) -> TestClient:
    return TestClient(create_app(Settings(**settings), FakeStore()))


def _token(**claims) -> str:
    body = {"sub": "mette", "iss": "dotnet-user-jwts", "aud": "http://localhost:5080", "exp": int(time.time()) + 600,
            "roles": ["ot-engineer"], **claims}
    return jwt.encode(body, KEY, algorithm="HS256")


JWT_SETTINGS = {"jwt_signing_keys": [KEY], "jwt_issuer": "dotnet-user-jwts", "jwt_audiences": ["http://localhost:5080"]}


def test_401_and_403_carry_the_csharp_problem_texts():
    client = _client(dev_headers=True)
    r = client.get("/signal-mapping/tags")
    assert r.status_code == 401
    assert r.json() == {"type": "https://tools.ietf.org/html/rfc9110#section-15.5.2", "title": "Unauthorized",
                        "status": 401, "detail": "Not signed in: send a valid bearer token."}
    r = client.get("/maintenance/signals", headers=OT_ENGINEER)
    assert r.status_code == 403
    assert r.json()["detail"] == "The token has no role that this route needs."


def test_development_headers_count_only_when_on():
    assert _client(dev_headers=False).get("/signal-mapping/tags", headers=OT_ENGINEER).status_code == 401


def test_dev_roles_are_comma_separated():
    headers = {"X-Dev-User": "x", "X-Dev-Roles": "maintenance-planner, ot-engineer"}
    client = _client(dev_headers=True)
    assert client.get("/signal-mapping/tags", headers=headers).status_code == 200
    assert client.get("/maintenance/signals", headers=headers).status_code == 200


def test_a_valid_bearer_token_signs_in():
    client = _client(**JWT_SETTINGS)
    assert client.get("/signal-mapping/tags", headers={"Authorization": f"Bearer {_token()}"}).status_code == 200
    one_role = _token(roles="ot-engineer")
    assert client.get("/signal-mapping/tags", headers={"Authorization": f"Bearer {one_role}"}).status_code == 200


def test_a_bad_token_is_401_and_a_token_without_the_role_is_403():
    client = _client(**JWT_SETTINGS)
    for token in [_token(exp=int(time.time()) - 10), _token(aud="other"), _token(iss="other"),
                  jwt.encode({"sub": "x", "exp": int(time.time()) + 60}, b"another-key-another-key-another!", "HS256")]:
        assert client.get("/signal-mapping/tags", headers={"Authorization": f"Bearer {token}"}).status_code == 401
    planner = _token(roles=["maintenance-planner"])
    assert client.get("/signal-mapping/tags", headers={"Authorization": f"Bearer {planner}"}).status_code == 403


def test_settings_from_env():
    s = Settings.from_env({"ASPNETCORE_ENVIRONMENT": "Development", "READ_JWT_SIGNING_KEYS": base64.b64encode(KEY).decode(),
                           "READ_JWT_AUDIENCES": "a, b", "KAIROS_SCHEMA": "strandvig"})
    assert s.dev_headers and s.jwt_signing_keys == [KEY] and s.jwt_audiences == ["a", "b"] and s.schema == "strandvig"
    assert not Settings.from_env({}).dev_headers
    assert Settings.from_env({"KAIROS_DEMO": "1"}).dev_headers
