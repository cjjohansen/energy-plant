"""The two HTTP sides the app talks to, from the server (NiceGUI runs this Python, the browser only draws).

- Reads: the Python read side (FastAPI, phase 8b), default http://127.0.0.1:5090. GET routes only.
- Writes: the C# app's Wolverine command endpoints, default http://localhost:5080. POST routes only.

Sign-in: the read side mints a token in Development (POST /dev/token, dev_signin.py with the `dotnet user-jwts` key
of the C# project, user_jwts.py). Both apps accept that token, so this app needs no token by hand. When the read side
cannot mint one (no user-jwts key yet: 409), the app falls back to the development headers X-Dev-User and
X-Dev-Roles, which both apps accept in Development.

No call sends an Idempotency-Key: the C# OpenAPI (http://localhost:5080/openapi/v1.json) declares none on the command
routes. A refusal comes back as problem details; `Problem` carries its title (the error name, for example
`WorkRequestNotFailed`), its detail and, for a 400, the field errors.
"""

from __future__ import annotations

import time
from dataclasses import dataclass, field
from typing import Any, Protocol

import httpx

from .people import Person


@dataclass
class Problem(Exception):
    status: int
    title: str
    detail: str = ""
    errors: dict[str, list[str]] = field(default_factory=dict)

    def __str__(self) -> str:
        return f"{self.status} {self.title}: {self.detail}"


def problem_from(response: httpx.Response) -> Problem:
    try:
        body = response.json()
    except ValueError:
        body = {}
    if not isinstance(body, dict):
        body = {}
    return Problem(
        status=response.status_code,
        title=str(body.get("title") or response.reason_phrase or "Error"),
        detail=str(body.get("detail") or ""),
        errors={k: list(v) for k, v in (body.get("errors") or {}).items()},
    )


class Reads(Protocol):
    async def get(self, path: str, person: Person) -> Any:
        """The JSON of a GET route: a list, a row, or None for 404. Raises Problem for any other refusal."""


class Commands(Protocol):
    async def send(self, path: str, body: dict[str, Any], person: Person) -> None:
        """POST a command. Returns on 2xx; raises Problem with the problem details otherwise."""


class SignIn:
    """The headers for a person: a bearer token minted by the read side, else the development headers."""

    def __init__(self, read_url: str, client: httpx.AsyncClient | None = None) -> None:
        self.read_url = read_url.rstrip("/")
        self.client = client or httpx.AsyncClient(timeout=10)
        self.tokens: dict[str, tuple[str, int]] = {}
        self.how: dict[str, str] = {}

    async def headers(self, person: Person) -> dict[str, str]:
        token, expires = self.tokens.get(person.role, ("", 0))
        if not token or expires - 60 < time.time():
            try:
                response = await self.client.post(f"{self.read_url}/dev/token", json={"role": person.role})
                if response.status_code == 200:
                    body = response.json()
                    token, expires = body["token"], int(body["expiresAt"])
                    self.tokens[person.role] = (token, expires)
            except httpx.HTTPError:
                token = ""
        if token:
            self.how[person.role] = "a token from the read side"
            return {"Authorization": f"Bearer {token}"}
        self.how[person.role] = "the development headers"
        return {"X-Dev-User": person.user_id, "X-Dev-Roles": person.role}

    def describe(self, person: Person) -> str:
        return self.how.get(person.role, "not signed in yet")


class HttpReads:
    def __init__(self, base_url: str, signin: SignIn, client: httpx.AsyncClient | None = None) -> None:
        self.base_url = base_url.rstrip("/")
        self.signin = signin
        self.client = client or httpx.AsyncClient(timeout=10)

    async def get(self, path: str, person: Person) -> Any:
        try:
            response = await self.client.get(self.base_url + path, headers=await self.signin.headers(person))
        except httpx.HTTPError as error:
            raise Problem(503, "ReadSideUnavailable", f"The read side at {self.base_url} does not answer: {error}")
        if response.status_code == 404:
            return None
        if response.status_code >= 400:
            raise problem_from(response)
        return response.json()


class HttpCommands:
    def __init__(self, base_url: str, signin: SignIn, client: httpx.AsyncClient | None = None) -> None:
        self.base_url = base_url.rstrip("/")
        self.signin = signin
        self.client = client or httpx.AsyncClient(timeout=15)

    async def send(self, path: str, body: dict[str, Any], person: Person) -> None:
        try:
            response = await self.client.post(self.base_url + path, json=body,
                                              headers=await self.signin.headers(person))
        except httpx.HTTPError as error:
            raise Problem(503, "CommandSideUnavailable", f"The C# app at {self.base_url} does not answer: {error}")
        if response.status_code >= 400:
            raise problem_from(response)
