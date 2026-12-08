"""Which regions make up the plant overview and the asset page of each person (overview.py, gap G7)."""

from __future__ import annotations

from strandvig_ui import overview, tessera

MODEL = tessera.load()


def test_jonas_home_is_the_plant_overview_with_parts_from_three_screens() -> None:
    parts = overview.plant_overview(MODEL, "MaintenancePlanner", MODEL.screens["PlantMap"])
    assert parts is not None
    assert [r.view for r in parts.kpis] == ["MaintenanceCounts"]  # KpiPanel
    assert [r.view for r in parts.status_maps] == ["AssetAlarmStatus"]  # AssetAlarmMap
    assert [r.view for r in parts.plant_maps] == ["Plants"]
    assert [r.view for r in parts.trees] == ["AssetTree"]
    assert parts.alarms is not None and parts.alarms.view == "AssetSignals"  # AssetTimelineList
    assert parts.others == []


def test_only_a_home_with_a_map_is_a_plant_overview() -> None:
    assert overview.plant_overview(MODEL, "MaintenancePlanner", MODEL.screens["AssetAlarmMap"]) is None
    assert overview.plant_overview(MODEL, "ControlEngineer", MODEL.screens["EngineerPlantMap"]) is None
    assert overview.plant_overview(MODEL, "AssetManager", MODEL.home("AssetManager")) is None


def test_each_person_gets_the_asset_page_of_their_own_navigation() -> None:
    assert overview.asset_screen(MODEL, "MaintenancePlanner").name == "AssetTimelineList"
    assert overview.asset_screen(MODEL, "ControlEngineer").name == "EngineerAssetTimelineList"
    assert overview.asset_screen(MODEL, "AssetManager").name == "AssetManagerAssetTimelineList"


def test_jonas_asset_page_merges_the_mapping_changes_and_has_the_trends() -> None:
    parts = overview.asset_page(MODEL, "MaintenancePlanner", MODEL.screens["AssetTimelineList"])
    assert parts is not None
    assert [r.view for r in parts.timelines] == ["AssetWorkRequestSteps", "AssetSignals", "MappingChangesOfAssets"]
    assert parts.trend is not None and parts.trend.view == "TagValues"
    assert parts.series is not None and parts.series.view == "TagSeries"
    assert parts.headers[0].view == "AssetAlarmStatus"  # name and status first


def test_sofie_asset_page_has_no_trends_and_takes_the_header_from_her_tree() -> None:
    parts = overview.asset_page(MODEL, "AssetManager", MODEL.screens["AssetManagerAssetTimelineList"])
    assert parts is not None and parts.trend is None
    assert parts.headers[0].view == "AssetTreeForAssetManager"


def test_severity_by_problem_code() -> None:
    assert [overview.severity(c) for c in ("HIHI", "LOLO", "HI", "lo", None)] == [
        "alarm", "alarm", "warning", "warning", "advisory"]


def test_two_assets_at_one_functional_location_both_show_in_the_tree() -> None:
    from strandvig_ui import rich

    region = MODEL.screens["AssetManagerAssetTree"].lists[0]
    rows = [
        {"assetId": "old", "assetName": "DH pump 2 motor (2011)", "functionalLocation": "KV2-FJV-P02-M",
         "decommissioned": True},
        {"assetId": "new", "assetName": "DH pump 2 motor (2026)", "functionalLocation": "KV2-FJV-P02-M",
         "decommissioned": False},
    ]
    (plant,) = rich.tree_nodes(region, rows, "assetId")
    pump = plant["children"][0]["children"][0]  # KV2 -> KV2-FJV -> KV2-FJV-P02
    assert [(n["id"], n["caption"]) for n in pump["children"]] == [
        ("old", "KV2-FJV-P02-M · out of service"), ("new", "KV2-FJV-P02-M")]
