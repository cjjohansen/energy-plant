"""The rich pages on NiceGUI's simulated user: the plant overview (map, asset tree, KPI tiles, alarm overview), the
asset page (header, trends with limit lines, open work requests, timeline newest first), and the Tessera rich
components on Mette's and Sofie's screens (emf-h1dlq, emf-1bxtf)."""

from __future__ import annotations

from typing import Any

from nicegui import ui
from nicegui.testing import User

from strandvig_ui import theme

from conftest import ASSET_PUMP
from test_pages import arrives

PLANT = "66666666-6666-6666-6666-666666666666"
ASSET_TURBINE = "99999999-9999-9999-9999-999999999999"
ASSET_FAN = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"
SERIES = "77777777-7777-7777-7777-777777777777"
COLOURS = {k: theme.oklch_to_hex(v) for k, v in theme.load().block("dark").items()}

ALARM_STATUS = [
    {"assetId": ASSET_PUMP, "assetNumber": "10023417", "assetName": "DH pump 3 motor", "plantCode": "KV2",
     "areaLocation": "KV2-FJV", "functionalLocation": "KV2-FJV-P03-M", "latitude": 55.65111, "longitude": 12.40059,
     "openWorkRequests": 2, "activeAlarms": 2, "alarmStatus": "open alarm"},
    {"assetId": ASSET_FAN, "assetNumber": "10017740", "assetName": "Boiler 1 flue gas fan", "plantCode": "KV2",
     "areaLocation": "KV2-KED", "functionalLocation": "KV2-KED-K01-FGF", "latitude": 55.6512, "longitude": 12.39963,
     "openWorkRequests": 1, "activeAlarms": 0, "alarmStatus": "open work request"},
    {"assetId": ASSET_TURBINE, "assetNumber": "10017702", "assetName": "Turbine 1 lube oil system", "plantCode": "KV2",
     "areaLocation": "KV2-TUR", "functionalLocation": "KV2-TUR-T01-LO", "latitude": 55.65084, "longitude": 12.40011,
     "openWorkRequests": 0, "activeAlarms": 0, "alarmStatus": "normal"},
]
TREE = [
    {"assetId": ASSET_PUMP, "assetNumber": "10023417", "assetName": "DH pump 3 motor", "assetClass": "MOTOR",
     "plantCode": "KV2", "areaLocation": "KV2-FJV", "functionalLocation": "KV2-FJV-P03-M",
     "parentFunctionalLocation": "KV2-FJV-P03", "latitude": 55.65111, "longitude": 12.40059, "decommissioned": False},
    {"assetId": ASSET_TURBINE, "assetNumber": "10017702", "assetName": "Turbine 1 lube oil system",
     "assetClass": "SYSTEM", "plantCode": "KV2", "areaLocation": "KV2-TUR", "functionalLocation": "KV2-TUR-T01-LO",
     "parentFunctionalLocation": "KV2-TUR-T01", "latitude": 55.65084, "longitude": 12.40011, "decommissioned": False},
]
SIGNALS = [
    {"signalId": "s-vt", "assetId": ASSET_PUMP, "workRequestId": "wr-1", "tagName": "KV2.P03.VT301",
     "problemCode": "HI", "outcome": "opened the work request", "triagedAt": "2026-11-27T13:00:00Z",
     "title": "DH pump 3 motor vibration high", "observedAt": "2026-11-27T12:59:42Z", "returnedToNormalAt": None},
    {"signalId": "s-lolo", "assetId": ASSET_TURBINE, "workRequestId": "wr-2", "tagName": "KV2.T01.PT101",
     "problemCode": "LOLO", "outcome": "opened the work request", "triagedAt": "2026-11-27T15:00:00Z",
     "title": "Turbine 1 lube oil pressure very low", "observedAt": "2026-11-27T14:59:42Z",
     "returnedToNormalAt": None},
    {"signalId": "s-tt", "assetId": ASSET_FAN, "workRequestId": "wr-3", "tagName": "KV2.K01.TT205",
     "problemCode": "HI", "outcome": "opened the work request", "triagedAt": "2026-11-27T15:30:00Z",
     "title": "Boiler 1 flue gas temperature high", "observedAt": "2026-11-27T15:29:42Z",
     "returnedToNormalAt": "2026-11-27T17:39:42Z"},
]
STEPS = [
    {"workRequestId": "wr-1", "assetId": ASSET_PUMP, "assetNumber": "10023417", "tagName": "KV2.P03.VT301",
     "problemCode": "HI", "priority": 2, "title": "DH pump 3 motor vibration high", "signalKind": "alarm",
     "observedAt": "2026-11-27T12:59:42Z", "openedAt": "2026-11-27T13:00:00Z", "workOrderNumber": "4000187233",
     "workOrderCreatedAt": "2026-11-27T14:39:42Z", "closedAt": None, "withdrawnAt": None},
    {"workRequestId": "wr-0", "assetId": ASSET_PUMP, "assetNumber": "10023417", "tagName": "KV2.P03.TT302",
     "problemCode": "HI", "priority": 3, "title": "DH pump 3 motor winding temperature high", "signalKind": "alarm",
     "observedAt": "2026-11-26T08:00:00Z", "openedAt": "2026-11-26T08:01:00Z", "workOrderNumber": "4000180001",
     "workOrderCreatedAt": "2026-11-26T08:30:00Z", "closedAt": "2026-11-26T16:00:00Z", "withdrawnAt": None},
]
CHANGES = [
    {"changeId": "c-1", "assetId": ASSET_PUMP, "assetNumber": "10023417", "tagId": "t-1", "tagName": "KV2.P03.VT301",
     "change": "mapped", "changedBy": "Mette Holm", "changedAt": "2026-11-25T09:00:00Z",
     "reason": "Sensor on the drive-end bearing of the motor."},
]
TAG_SERIES = [
    {"seriesId": SERIES, "tagName": "KV2.P03.VT301", "tagDescription": "DH pump 3 motor bearing vibration",
     "engineeringUnit": "mm/s", "plantCode": "KV2", "hiLimit": 7.1, "hiHiLimit": 9.0, "loLimit": 0.0,
     "loLoLimit": None, "latestValue": 7.4, "latestSampledAt": "2026-11-27T17:45:00Z"},
    {"seriesId": "other", "tagName": "KV2.K01.TT299", "tagDescription": "Spare", "engineeringUnit": "°C",
     "plantCode": "KV2", "hiLimit": 150.0, "hiHiLimit": None, "loLimit": None, "loLoLimit": None,
     "latestValue": 20.9, "latestSampledAt": "2026-11-27T17:45:00Z"},
]


def values(series_id: str, tag: str) -> list[dict[str, Any]]:
    """Three points: one older than 24 hours (left out), two inside."""
    limits = {"hiLimit": 7.1, "hiHiLimit": 9.0, "loLimit": 0.0, "loLoLimit": None}
    return [
        {"sampleId": f"{tag}-0", "seriesId": series_id, "tagName": tag, "value": 2.1, "engineeringUnit": "mm/s",
         "sampledAt": "2026-11-26T12:00:00Z", **limits},
        {"sampleId": f"{tag}-1", "seriesId": series_id, "tagName": tag, "value": 3.2, "engineeringUnit": "mm/s",
         "sampledAt": "2026-11-27T06:00:00Z", **limits},
        {"sampleId": f"{tag}-2", "seriesId": series_id, "tagName": tag, "value": 7.4, "engineeringUnit": "mm/s",
         "sampledAt": "2026-11-27T17:45:00Z", **limits},
    ]


def rich_rows(reads) -> None:
    reads.rows.update({
        "/signal-mapping/plants": [{"plantId": PLANT, "plantCode": "KV2", "plantName": "Søholm Kraftvarmeværk",
                                    "latitude": 55.65102, "longitude": 12.40011}],
        "/signal-mapping/asset-tree": TREE,
        "/maintenance/asset-alarm-status": ALARM_STATUS,
        f"/maintenance/asset-alarm-status?assetId={ASSET_PUMP}": ALARM_STATUS[:1],
        "/maintenance/maintenance-counts": {"id": "MaintenanceCounts", "openWorkRequests": 3, "closedWorkRequests": 1},
        "/maintenance/asset-signals": SIGNALS,
        f"/maintenance/asset-signals?assetId={ASSET_PUMP}": SIGNALS[:1],
        f"/maintenance/asset-work-request-steps?assetId={ASSET_PUMP}": STEPS,
        f"/signal-mapping/mapping-changes-of-assets?assetId={ASSET_PUMP}": CHANGES,
        "/measurements/tag-series": TAG_SERIES,
        f"/measurements/tag-values?seriesId={SERIES}": values(SERIES, "KV2.P03.VT301"),
        "/measurements/tag-values?seriesId=other": [],
    })


def one(user: User, marker: str) -> Any:
    found = user.find(marker=marker).elements
    assert len(found) == 1, f"{marker}: {len(found)} elements"
    return next(iter(found))


def pins(m: ui.leaflet) -> dict[str, dict[str, Any]]:
    return {layer.args[1]["pinKey"]: layer.args[1] for layer in m.layers
            if getattr(layer, "name", "") == "circleMarker"}


def texts(user: User, marker: str) -> list[str]:
    element = one(user, marker)
    return [e.text for e in element.descendants() if isinstance(e, ui.label)]


# ---- the plant overview ------------------------------------------------------------------------------------------


async def test_the_plant_overview_shows_the_kpi_tiles_from_tessera_and_the_alarm_counts(app_user: User, fakes) -> None:
    reads, _ = fakes
    rich_rows(reads)
    await app_user.open("/jonas/plant-overview")
    await app_user.should_see("Open work requests")  # the KpiTile slots of KpiPanel (Tessera)
    assert one(app_user, "kpi-openWorkRequests").text == "3"
    assert one(app_user, "kpi-closedWorkRequests").text == "1"
    assert one(app_user, "kpi-assets-in-alarm").text == "1"  # one asset in the status 'open alarm'
    assert one(app_user, "kpi-active-alarms").text == "2"  # two signals not returned to normal
    assert ("/maintenance/maintenance-counts", "maintenance-planner") in reads.calls


async def test_the_map_colours_each_asset_by_its_alarm_status_and_shows_the_plants(app_user: User, fakes) -> None:
    reads, _ = fakes
    rich_rows(reads)
    await app_user.open("/jonas/plant-overview")
    await app_user.should_see(marker="map")
    found = pins(one(app_user, "map"))
    assert found[ASSET_PUMP]["fillColor"] == COLOURS["--status-alarm"]
    assert found[ASSET_FAN]["fillColor"] == COLOURS["--status-warning"]
    assert found[ASSET_TURBINE]["fillColor"] == COLOURS["--status-normal"]
    assert found[ASSET_PUMP]["pinLabel"] == "DH pump 3 motor · open alarm"
    assert found[PLANT]["pinLabel"] == "Søholm Kraftvarmeværk"  # the plant pin, from the PlantMap Map region
    tiles = [layer for layer in one(app_user, "map").layers if getattr(layer, "url_template", "")]
    assert tiles and "tile.openstreetmap.org" in tiles[0].url_template


async def test_the_asset_tree_places_each_asset_by_its_functional_location(app_user: User, fakes) -> None:
    reads, _ = fakes
    rich_rows(reads)
    await app_user.open("/jonas/plant-overview")
    tree = one(app_user, "tree-list-asset-tree")
    (plant,) = tree.props["nodes"]
    assert plant["label"] == "KV2 · Søholm Kraftvarmeværk"
    area = next(n for n in plant["children"] if n["id"] == "path:KV2-FJV")
    pump = area["children"][0]["children"][0]  # KV2-FJV -> KV2-FJV-P03 -> KV2-FJV-P03-M
    assert pump["id"] == ASSET_PUMP and pump["label"] == "DH pump 3 motor" and pump["caption"] == "KV2-FJV-P03-M"
    assert pump["iconColor"] == "status-alarm"  # the alarm status of the map, on the tree


async def test_picking_an_asset_in_the_tree_opens_the_asset_page(app_user: User, fakes) -> None:
    reads, _ = fakes
    rich_rows(reads)
    await app_user.open("/jonas/plant-overview")
    app_user.find(marker="tree-list-asset-tree").trigger("update:selected", ASSET_PUMP)
    await arrives(app_user, f"/jonas/asset-timeline?asset={ASSET_PUMP}")


async def test_the_alarm_overview_groups_active_alarms_by_severity_and_shows_return_to_normal(
        app_user: User, fakes) -> None:
    reads, _ = fakes
    rich_rows(reads)
    await app_user.open("/jonas/plant-overview")
    await app_user.should_see(marker="alarm-overview")
    assert "Turbine 1 lube oil pressure very low" in texts(app_user, "alarms-alarm")  # LOLO
    assert "DH pump 3 motor vibration high" in texts(app_user, "alarms-warning")  # HI
    returned = texts(app_user, "alarms-returned")  # information, not an active alarm
    assert "Boiler 1 flue gas temperature high" in returned
    assert any("back to normal 2026-11-27 17:39" in t for t in returned)
    app_user.find(marker="alarm-s-lolo").click()
    await arrives(app_user, f"/jonas/asset-timeline?asset={ASSET_TURBINE}")


async def test_the_plant_overview_with_no_plants_says_so(app_user: User) -> None:
    await app_user.open("/jonas/plant-overview")
    await app_user.should_see("No plants yet: the ERP has not published any")


# ---- the asset page ----------------------------------------------------------------------------------------------


async def test_the_asset_page_shows_the_header_from_the_alarm_status(app_user: User, fakes) -> None:
    reads, _ = fakes
    rich_rows(reads)
    await app_user.open(f"/jonas/asset-timeline?asset={ASSET_PUMP}")
    assert one(app_user, "asset-name").text == "DH pump 3 motor"
    await app_user.should_see("KV2-FJV-P03-M · KV2")
    assert "open alarm" in texts(app_user, "asset-status")


async def test_the_asset_timeline_merges_work_requests_signals_and_mapping_changes_newest_first(
        app_user: User, fakes) -> None:
    reads, _ = fakes
    rich_rows(reads)
    await app_user.open(f"/jonas/asset-timeline?asset={ASSET_PUMP}")
    shown = texts(app_user, "asset-timeline")
    times = [t for t in shown if t[:4] == "2026" and len(t) == 16]
    assert times == sorted(times, reverse=True)
    assert times[:2] == ["2026-11-27 13:00", "2026-11-27 13:00"]  # the work request and the signal that opened it
    assert "mapped" in shown  # the mapping change, from the Mapping changes screen under /asset-timeline
    assert times[-1] == "2026-11-25 09:00"
    assert (f"/signal-mapping/mapping-changes-of-assets?assetId={ASSET_PUMP}", "maintenance-planner") in reads.calls


async def test_the_asset_page_lists_its_open_work_requests(app_user: User, fakes) -> None:
    reads, _ = fakes
    rich_rows(reads)
    await app_user.open(f"/jonas/asset-timeline?asset={ASSET_PUMP}")
    shown = texts(app_user, "open-work-requests")
    assert "Open work requests · 1" in shown
    assert "DH pump 3 motor vibration high" in shown
    assert "DH pump 3 motor winding temperature high" not in shown  # closed


async def test_the_asset_page_draws_the_trend_of_its_tags_with_the_limit_lines(app_user: User, fakes) -> None:
    reads, _ = fakes
    rich_rows(reads)
    await app_user.open(f"/jonas/asset-timeline?asset={ASSET_PUMP}")
    await app_user.should_see(marker="trend-KV2.P03.VT301")
    await app_user.should_not_see(marker="trend-KV2.K01.TT299")  # a tag of another asset
    chart = one(app_user, "chart-trend-KV2.P03.VT301")
    series = chart.options["series"][0]
    assert [p[1] for p in series["data"]] == [3.2, 7.4]  # the last 24 hours, in sampledAt order
    lines = {line["name"]: line for line in series["markLine"]["data"]}
    assert set(lines) == {"HI", "HIHI"}  # loLimit 0.0 and loLoLimit null: no line
    assert lines["HIHI"]["lineStyle"]["color"] == COLOURS["--status-alarm"]
    assert lines["HI"]["lineStyle"]["color"] == COLOURS["--status-warning"]
    assert (f"/measurements/tag-values?seriesId={SERIES}", "maintenance-planner") in reads.calls


async def test_the_asset_page_with_no_asset_offers_a_picker_and_the_whole_timeline(app_user: User, fakes) -> None:
    reads, _ = fakes
    rich_rows(reads)
    reads.rows["/maintenance/asset-work-request-steps"] = STEPS
    await app_user.open("/jonas/asset-timeline")
    await app_user.should_see(marker="asset-picker")
    await app_user.should_see("Pick an asset to see its trends and its timeline. Below: everything, newest first.")
    await app_user.should_not_see(marker="open-work-requests")
    assert "Turbine 1 lube oil pressure very low" not in texts(app_user, "asset-timeline")  # no step of it
    assert "opened the work request" in texts(app_user, "asset-timeline")  # signals: the outcome is the title


# ---- the rich components on the plain screens ------------------------------------------------------------------


async def test_the_trends_page_draws_one_trend_per_series(app_user: User, fakes) -> None:
    reads, _ = fakes
    rich_rows(reads)
    await app_user.open("/jonas/tag-trends")
    await app_user.should_see(marker="trend-KV2.P03.VT301")
    await app_user.should_see(marker="trend-KV2.K01.TT299")
    await app_user.should_see("7.4 mm/s")
    card = one(app_user, "trend-KV2.P03.VT301")
    assert "sv-text-warning" in {c for el in card.descendants() for c in el.classes}  # 7.4 is above HI 7.1
    assert ("/measurements/tag-values?seriesId=other", "maintenance-planner") in reads.calls
    assert ("/measurements/tag-values", "maintenance-planner") not in reads.calls  # never every value of every tag


async def test_the_asset_alarm_page_shows_the_map_over_the_table_and_a_coloured_status(app_user: User, fakes) -> None:
    reads, _ = fakes
    rich_rows(reads)
    await app_user.open("/jonas/asset-alarms")
    assert pins(one(app_user, "map"))[ASSET_PUMP]["fillColor"] == COLOURS["--status-alarm"]
    await app_user.should_see(marker=f"row-{ASSET_PUMP}")
    app_user.find(marker=f"asset-{ASSET_PUMP}").click()  # the asset number opens the asset page
    await arrives(app_user, f"/jonas/asset-timeline?asset={ASSET_PUMP}")


async def test_mette_gets_her_maps_and_her_asset_page_from_tessera(app_user: User, fakes) -> None:
    reads, _ = fakes
    reads.rows["/signal-mapping/plants-for-engineer"] = [
        {"plantId": PLANT, "plantCode": "KV2", "plantName": "Søholm Kraftvarmeværk",
         "latitude": 55.65102, "longitude": 12.40011}]
    reads.rows["/maintenance/asset-alarm-status-for-engineer"] = ALARM_STATUS
    await app_user.open("/mette/plant-overview")
    await app_user.should_see("Søholm Kraftvarmeværk")
    assert PLANT in pins(one(app_user, "map"))
    await app_user.should_not_see(marker="alarm-overview")  # her home is the tag list, not a plant overview
    await app_user.open("/mette/asset-alarms")
    assert pins(one(app_user, "map"))[ASSET_FAN]["fillColor"] == COLOURS["--status-warning"]
    await app_user.open(f"/mette/asset-timeline?asset={ASSET_PUMP}")
    await app_user.should_not_see(marker="trend-KV2.P03.VT301")  # no TrendChart in her navigation
    assert (f"/maintenance/asset-work-request-steps-for-engineer?assetId={ASSET_PUMP}", "ot-engineer") in reads.calls
    assert (f"/maintenance/asset-signals-for-engineer?assetId={ASSET_PUMP}", "ot-engineer") in reads.calls


async def test_sofie_gets_the_asset_tree_and_her_asset_page(app_user: User, fakes) -> None:
    reads, _ = fakes
    reads.rows["/signal-mapping/asset-tree-for-asset-manager"] = TREE
    reads.rows[f"/signal-mapping/asset-tree-for-asset-manager?assetId={ASSET_PUMP}"] = TREE[:1]
    await app_user.open("/sofie/asset-tree")
    tree = one(app_user, "tree-list")
    assert tree.props["nodes"][0]["id"] == "path:KV2"
    await app_user.open(f"/sofie/asset-timeline?asset={ASSET_PUMP}")
    assert one(app_user, "asset-name").text == "DH pump 3 motor"  # the header from her asset tree
    await app_user.should_see("KV2-FJV-P03-M · MOTOR · KV2")
    assert (f"/maintenance/asset-work-request-steps-for-asset-manager?assetId={ASSET_PUMP}", "asset-manager") \
        in reads.calls
