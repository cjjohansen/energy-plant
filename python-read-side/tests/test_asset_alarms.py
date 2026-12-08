"""Slices AssetAlarms and EngineerAssetAlarms, and the role copies of the rich screens (emf-bmh2k.3): EngineerPlantOverview,
EngineerAssetTimeline, EngineerAssetMappingChanges, AssetManagerAssetTree, AssetManagerAssetTimeline."""

from conftest import ASSET_MANAGER, OT_ENGINEER, PLANNER
from test_asset_timeline import CHANGE_ROW, SIGNAL_ROW, STEPS_ROW
from test_plant_overview import PLANT_ROW, TREE_ROW

ASSET = "a3c7e2b0-5d4f-4c11-8e7a-2f9b3c4d5e01"
OTHER_ASSET = "a3c7e2b0-5d4f-4c11-8e7a-2f9b3c4d5e02"

STATUS_ROW = {"AssetId": ASSET, "AssetNumber": "10023417", "AssetName": "DH pump 3 motor", "PlantCode": "KV2",
              "AreaLocation": "KV2-FJV", "FunctionalLocation": "KV2-FJV-P03-M", "Latitude": 55.65118,
              "Longitude": 12.40203, "OpenWorkRequests": 1, "ActiveAlarms": 1, "AlarmStatus": "open alarm"}


def test_asset_alarm_status_filtered_by_asset(client, store):
    store.docs["AssetAlarmStatusRow"] = [STATUS_ROW, STATUS_ROW | {"AssetId": OTHER_ASSET, "OpenWorkRequests": 0,
                                                                   "ActiveAlarms": 0, "AlarmStatus": "normal"}]
    rows = client.get("/maintenance/asset-alarm-status", params={"assetId": ASSET}, headers=PLANNER).json()
    assert rows == [{"assetId": ASSET, "assetNumber": "10023417", "assetName": "DH pump 3 motor", "plantCode": "KV2",
                     "areaLocation": "KV2-FJV", "functionalLocation": "KV2-FJV-P03-M", "latitude": 55.65118,
                     "longitude": 12.40203, "openWorkRequests": 1, "activeAlarms": 1, "alarmStatus": "open alarm"}]


def test_asset_alarm_status_for_the_engineer(client, store):
    store.docs["AssetAlarmStatusForEngineerRow"] = [STATUS_ROW | {"AlarmStatus": "open work request", "ActiveAlarms": 0}]
    rows = client.get("/maintenance/asset-alarm-status-for-engineer", headers=OT_ENGINEER).json()
    assert [(r["assetId"], r["alarmStatus"]) for r in rows] == [(ASSET, "open work request")]


def test_the_engineer_copies_read_their_own_tables(client, store):
    store.docs["PlantsForEngineerRow"] = [PLANT_ROW]
    store.docs["AssetWorkRequestStepsForEngineerRow"] = [STEPS_ROW]
    store.docs["AssetSignalsForEngineerRow"] = [SIGNAL_ROW]
    store.docs["MappingChangesOfAssetsForEngineerRow"] = [CHANGE_ROW]
    assert len(client.get("/signal-mapping/plants-for-engineer", headers=OT_ENGINEER).json()) == 1
    assert len(client.get("/maintenance/asset-work-request-steps-for-engineer", params={"assetId": ASSET},
                          headers=OT_ENGINEER).json()) == 1
    assert len(client.get("/maintenance/asset-signals-for-engineer", params={"assetId": ASSET},
                          headers=OT_ENGINEER).json()) == 1
    assert len(client.get("/signal-mapping/mapping-changes-of-assets-for-engineer", params={"assetId": ASSET},
                          headers=OT_ENGINEER).json()) == 1
    # the planner's tables are not the engineer's
    assert client.get("/maintenance/asset-signals", headers=PLANNER).json() == []


def test_the_asset_manager_copies_read_their_own_tables(client, store):
    store.docs["AssetTreeForAssetManagerRow"] = [TREE_ROW]
    store.docs["AssetWorkRequestStepsForAssetManagerRow"] = [STEPS_ROW]
    store.docs["AssetSignalsForAssetManagerRow"] = [SIGNAL_ROW]
    assert len(client.get("/signal-mapping/asset-tree-for-asset-manager", headers=ASSET_MANAGER).json()) == 1
    assert len(client.get("/maintenance/asset-work-request-steps-for-asset-manager", params={"assetId": ASSET},
                          headers=ASSET_MANAGER).json()) == 1
    assert len(client.get("/maintenance/asset-signals-for-asset-manager", params={"assetId": OTHER_ASSET},
                          headers=ASSET_MANAGER).json()) == 0


def test_each_new_route_has_its_role(client):
    routes = {
        "/maintenance/asset-alarm-status": (PLANNER, OT_ENGINEER),
        "/maintenance/asset-alarm-status-for-engineer": (OT_ENGINEER, PLANNER),
        "/signal-mapping/plants-for-engineer": (OT_ENGINEER, PLANNER),
        "/maintenance/asset-work-request-steps-for-engineer": (OT_ENGINEER, ASSET_MANAGER),
        "/maintenance/asset-signals-for-engineer": (OT_ENGINEER, PLANNER),
        "/signal-mapping/mapping-changes-of-assets-for-engineer": (OT_ENGINEER, PLANNER),
        "/signal-mapping/asset-tree-for-asset-manager": (ASSET_MANAGER, PLANNER),
        "/maintenance/asset-work-request-steps-for-asset-manager": (ASSET_MANAGER, OT_ENGINEER),
        "/maintenance/asset-signals-for-asset-manager": (ASSET_MANAGER, PLANNER),
    }
    for path, (allowed, other) in routes.items():
        assert client.get(path, headers=allowed).status_code == 200, path
        assert client.get(path, headers=other).status_code == 403, path
        id_filter = "plantId" if path.endswith("/plants-for-engineer") else "assetId"
        assert client.get(path, params={id_filter: "nope"}, headers=allowed).status_code == 400, path
