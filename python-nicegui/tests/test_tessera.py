"""The Tessera file as the app reads it, the show/hide conditions, and the routes against both OpenAPI contracts."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from strandvig_ui import tessera
from strandvig_ui.conditions import holds
from strandvig_ui.tessera import humanize

RUN = Path(__file__).resolve().parents[2]
MODEL = tessera.load()


def test_each_person_gets_the_navigation_of_their_persona() -> None:
    assert [s.label for s in MODEL.screens_for("ControlEngineer")] == [
        "Tags", "Tags to map", "Assets", "Signals", "Parked signals", "Needs attention",
        "Asset alarms", "Plants", "Asset timeline", "Mapping changes"]
    assert [s.label for s in MODEL.screens_for("MaintenancePlanner")] == [
        "Plant overview", "Asset alarms", "KPIs", "Asset timeline", "Trends", "Mapping changes",
        "Assets", "Signals", "Work requests", "Needs attention"]
    assert MODEL.home("MaintenancePlanner").name == "PlantMap"
    assert [s.label for s in MODEL.screens_for("AssetManager")] == [
        "Tags", "Tags to map", "Assets", "Asset tree", "Asset timeline"]
    assert MODEL.home("AssetManager").name == "AssetManagerTagList"


def test_a_screen_holds_its_lists_its_detail_and_its_row_actions() -> None:
    tags = MODEL.screens["TagList"]
    assert [r.view for r in tags.lists] == ["Tags", "MappedAssetStatus"]
    assert tags.detail is not None and tags.detail.key == "tagId"
    assert {launch.task for launch in tags.launches} == {"MapTagToAsset", "UnmapTag"}
    assert tags.lists[0].shown(on_demand=False) == [
        "tagName", "mapped", "tagDescription", "plantCode", "assetNumber", "assetName"]  # engineeringUnit: on-demand
    needs = MODEL.screens["NeedsAttention"]
    assert {(launch.task, launch.view) for launch in needs.launches} == {
        ("RetryParkedSignalAsPlanner", "ParkedSignalsForPlanner"),
        ("RetryWorkRequest", "FailedWorkRequests"),
        ("WithdrawWorkRequest", "FailedWorkRequests"),
    }


def test_a_task_has_its_words_its_recovery_texts_and_where_it_goes_after() -> None:
    unmap = MODEL.tasks["UnmapTag"]
    assert unmap.title == "Remove the mapping"
    assert unmap.route == "/signal-mapping/unmap-tag"
    assert unmap.recovery["TagNotMapped"] == "The tag is not linked to an asset."
    assert unmap.after_success == "TagsToMap"
    assert MODEL.tasks["RetryWorkRequest"].component == "TaskButton"
    offered = MODEL.tasks["UnmapTagOfDecommissionedAsset"].launches[0].offered_when
    assert offered == "view:TagsForAssetManager.field:mapped"


@pytest.mark.parametrize(("condition", "row", "expected"), [
    (None, {}, True),
    ("view:Tags.field:mapped", {"mapped": True}, True),
    ("view:Tags.field:mapped", {"mapped": False}, False),
    ("view:Tags.field:mapped", {}, False),
    ({"not": "view:Tags.field:mapped"}, {"mapped": False}, True),
    ({"not": "view:Tags.field:mapped"}, {}, True),
    ({"not": "view:Tags.field:mapped"}, {"mapped": True}, False),
    ({"field": "view:Tags.field:kind", "is": "alarm"}, {"kind": "alarm"}, True),
    ({"field": "view:Tags.field:kind", "is": ["alarm", "finding"]}, {"kind": "finding"}, True),
    ({"field": "view:Tags.field:kind", "is": "alarm"}, {}, False),
    ({"field": "view:Tags.field:kind", "isNot": "alarm"}, {"kind": "finding"}, True),
    ({"field": "view:Tags.field:kind", "isNot": "alarm"}, {}, True),
    (["view:Tags.field:mapped", {"field": "view:Tags.field:kind", "is": "alarm"}],
     {"mapped": True, "kind": "finding"}, False),
])
def test_conditions(condition, row, expected) -> None:
    assert holds(condition, {"Tags": row}) is expected


def test_humanize_follows_the_generated_web() -> None:
    assert humanize("tagName") == "Tag name"
    assert humanize("ParkedSignalsForPlanner") == "Parked signals for planner"


def _operations(path: Path, method: str) -> set[str]:
    spec = json.loads(path.read_text(encoding="utf-8"))
    return {p for p, ops in spec["paths"].items() if method in ops}


def test_every_task_route_is_a_command_of_the_csharp_contract() -> None:
    posts = _operations(RUN / "app" / "openapi.json", "post")
    assert {task.route for task in MODEL.tasks.values()} <= posts


def test_every_read_route_is_a_route_of_the_read_side_contract() -> None:
    gets = _operations(RUN / "contracts" / "openapi.json", "get")
    routes = {r.route for s in MODEL.screens.values() for r in s.lists + s.summaries}
    routes |= {s.detail.route for s in MODEL.screens.values() if s.detail}
    assert routes <= gets
