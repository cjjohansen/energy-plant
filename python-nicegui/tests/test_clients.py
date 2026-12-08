"""The HTTP clients: sign-in through the read side's /dev/token, the fallback, and problem details."""

from __future__ import annotations

import time

import httpx
import pytest

from strandvig_ui.clients import HttpCommands, HttpReads, Problem, SignIn
from strandvig_ui.people import JONAS


def _client(handler) -> httpx.AsyncClient:
    return httpx.AsyncClient(transport=httpx.MockTransport(handler))


async def test_sign_in_uses_a_token_from_the_read_side_and_keeps_it() -> None:
    calls = []

    def read_side(request: httpx.Request) -> httpx.Response:
        calls.append(request)
        return httpx.Response(200, json={"token": "abc", "expiresAt": int(time.time()) + 3600})

    signin = SignIn("http://read", _client(read_side))
    assert await signin.headers(JONAS) == {"Authorization": "Bearer abc"}
    assert await signin.headers(JONAS) == {"Authorization": "Bearer abc"}
    assert len(calls) == 1 and calls[0].url.path == "/dev/token"
    assert b'"maintenance-planner"' in calls[0].content
    assert signin.describe(JONAS) == "a token from the read side"


async def test_sign_in_falls_back_to_the_development_headers() -> None:
    signin = SignIn("http://read", _client(lambda r: httpx.Response(409, json={"detail": "no key"})))
    assert await signin.headers(JONAS) == {"X-Dev-User": JONAS.user_id, "X-Dev-Roles": "maintenance-planner"}
    assert signin.describe(JONAS) == "the development headers"


class _Headers(SignIn):
    def __init__(self) -> None:
        super().__init__("http://read")

    async def headers(self, person):  # noqa: ANN001
        return {"X-Dev-User": person.user_id, "X-Dev-Roles": person.role}


async def test_a_command_refusal_becomes_a_problem() -> None:
    def csharp(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/maintenance/retry-work-request"
        assert request.headers["X-Dev-Roles"] == "maintenance-planner"
        return httpx.Response(409, json={"title": "WorkRequestNotFailed", "status": 409, "detail": "Not failed."},
                              headers={"Content-Type": "application/problem+json"})

    commands = HttpCommands("http://cs", _Headers(), _client(csharp))
    with pytest.raises(Problem) as refused:
        await commands.send("/maintenance/retry-work-request", {"workRequestId": "x"}, JONAS)
    assert (refused.value.status, refused.value.title, refused.value.detail) == (409, "WorkRequestNotFailed",
                                                                                  "Not failed.")


async def test_a_validation_error_keeps_the_field_errors() -> None:
    body = {"title": "One or more validation errors occurred.", "status": 400, "errors": {"reason": ["Required."]}}
    commands = HttpCommands("http://cs", _Headers(), _client(lambda r: httpx.Response(400, json=body)))
    with pytest.raises(Problem) as refused:
        await commands.send("/signal-mapping/unmap-tag", {}, JONAS)
    assert refused.value.errors == {"reason": ["Required."]}


async def test_a_read_404_is_none_and_a_success_is_the_json() -> None:
    def read_side(request: httpx.Request) -> httpx.Response:
        return httpx.Response(404) if "detail" in request.url.path else httpx.Response(200, json=[{"a": 1}])

    reads = HttpReads("http://read", _Headers(), _client(read_side))
    assert await reads.get("/maintenance/work-request-detail/x", JONAS) is None
    assert await reads.get("/maintenance/work-request-rows", JONAS) == [{"a": 1}]


async def test_a_side_that_does_not_answer_is_a_problem() -> None:
    def down(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("refused")

    with pytest.raises(Problem) as refused:
        await HttpCommands("http://cs", _Headers(), _client(down)).send("/x", {}, JONAS)
    assert refused.value.title == "CommandSideUnavailable"
