"""Test helpers: a fake read side, a faked C# command client, and the app's pages on NiceGUI's simulated user.

NiceGUI's `user` fixture runs the pages in this process with no browser (nicegui.testing.user_plugin). The tests
register the pages after the fixture starts the simulated app (`main_file = ""` in pyproject.toml).
"""

from __future__ import annotations

from typing import Any

import pytest

from strandvig_ui import tessera
from strandvig_ui.clients import Problem
from strandvig_ui.pages import Services, register
from strandvig_ui.people import Person

pytest_plugins = ["nicegui.testing.user_plugin"]

TAG_MAPPED = "11111111-1111-1111-1111-111111111111"
TAG_SPARE = "22222222-2222-2222-2222-222222222222"
ASSET_PUMP = "33333333-3333-3333-3333-333333333333"
WORK_REQUEST = "44444444-4444-4444-4444-444444444444"
SIGNAL = "55555555-5555-5555-5555-555555555555"


def read_rows() -> dict[str, Any]:
    """The read side's answers by path, in the JSON shape of python-read-side (camelCase)."""
    return {
        "/signal-mapping/tags": [
            {"tagId": TAG_MAPPED, "tagName": "KV2.P03.VT301", "tagDescription": "Pump 3 vibration",
             "engineeringUnit": "mm/s", "plantCode": "KV2", "mapped": True, "assetId": ASSET_PUMP,
             "assetNumber": "10023417", "assetName": "Pump 3"},
            {"tagId": TAG_SPARE, "tagName": "KV2.P03.VT309", "tagDescription": "Spare", "engineeringUnit": "mm/s",
             "plantCode": "KV2", "mapped": False, "assetId": None, "assetNumber": None, "assetName": None},
        ],
        "/signal-mapping/mapped-asset-status": [],
        f"/signal-mapping/tag-detail/{TAG_SPARE}": {
            "tagId": TAG_SPARE, "tagName": "KV2.P03.VT309", "mapped": False, "plantCode": "KV2",
            "unmapReason": "Spare tag, sensor removed", "unmappedBy": "Mette Holm",
            "unmappedAt": "2026-11-20T08:15:00Z",
        },
        f"/signal-mapping/tag-detail/{TAG_MAPPED}": {
            "tagId": TAG_MAPPED, "tagName": "KV2.P03.VT301", "mapped": True, "plantCode": "KV2",
            "assetNumber": "10023417", "unmapReason": "an older reason",
        },
        "/signal-mapping/assets": [
            {"assetId": ASSET_PUMP, "assetNumber": "10023417", "assetName": "Pump 3"},
        ],
        "/maintenance/failed-work-requests": [
            {"workRequestId": WORK_REQUEST, "tagName": "KV2.T01.PT101", "problemCode": "LOLO",
             "assetNumber": "10017702", "why": "Functional location KV2-T01-LO is blocked.",
             "reasonCode": "FL-BLOCKED", "since": "2026-11-27T11:43:32.5617945Z"},
        ],
        "/maintenance/parked-signals-for-planner": [],
    }


class FakeReads:
    def __init__(self, rows: dict[str, Any]) -> None:
        self.rows = rows
        self.calls: list[tuple[str, str]] = []

    async def get(self, path: str, person: Person) -> Any:
        self.calls.append((path, person.role))
        if path not in self.rows:
            return None
        return self.rows[path]


class FakeCommands:
    """The C# app: records each command; `refuse` maps a path to the Problem it answers."""

    def __init__(self) -> None:
        self.sent: list[tuple[str, dict[str, Any], str]] = []
        self.refuse: dict[str, Problem] = {}
        self.on_send: Any = None

    async def send(self, path: str, body: dict[str, Any], person: Person) -> None:
        self.sent.append((path, body, person.role))
        if path in self.refuse:
            raise self.refuse[path]
        if self.on_send:
            self.on_send(path, body)


@pytest.fixture
def fakes() -> tuple[FakeReads, FakeCommands]:
    return FakeReads(read_rows()), FakeCommands()


@pytest.fixture
async def app_user(user, fakes):
    reads, commands = fakes
    register(Services(tessera=tessera.load(), reads=reads, commands=commands,
                      refresh_seconds=0, catch_up_seconds=0))
    return user
