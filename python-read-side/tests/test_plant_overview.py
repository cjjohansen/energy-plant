"""Slice PlantOverview: GET /signal-mapping/plants, /signal-mapping/plant-detail/{plantId}, /signal-mapping/asset-tree."""

from uuid import UUID

from conftest import OT_ENGINEER, PLANNER

PLANT = "5f0c1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a21"
ASSET = "a3c7e2b0-5d4f-4c11-8e7a-2f9b3c4d5e01"
PLANT_ROW = {"PlantId": PLANT, "PlantCode": "KV2", "PlantName": "Søholm Kraftvarmeværk",
             "Latitude": 55.65102, "Longitude": 12.40011}
TREE_ROW = {"AssetId": ASSET, "AssetNumber": "10023417", "AssetName": "DH pump 3 motor", "AssetClass": "MOTOR",
            "PlantCode": "KV2", "AreaLocation": "KV2-FJV", "FunctionalLocation": "KV2-FJV-P03-M",
            "ParentFunctionalLocation": "KV2-FJV-P03", "Latitude": 55.6512, "Longitude": 12.4004, "Decommissioned": False}


def test_plants_answers_camel_case_with_the_coordinates(client, store):
    store.docs["PlantsRow"] = [PLANT_ROW]
    r = client.get("/signal-mapping/plants", params={"plantId": PLANT}, headers=PLANNER)
    assert r.json() == [{"plantId": PLANT, "plantCode": "KV2", "plantName": "Søholm Kraftvarmeværk",
                         "latitude": 55.65102, "longitude": 12.40011}]
    assert store.calls[-1][2] == {"PlantId": UUID(PLANT)}


def test_plant_detail_and_404(client, store):
    store.docs["PlantDetailRow"] = [PLANT_ROW | {"KnownAt": "2026-11-20T08:00:00.123456789Z"}]
    r = client.get(f"/signal-mapping/plant-detail/{PLANT}", headers=PLANNER)
    assert r.json()["knownAt"] == "2026-11-20T08:00:00.123456789Z"
    assert client.get(f"/signal-mapping/plant-detail/{ASSET}", headers=PLANNER).status_code == 404


def test_asset_tree_keeps_the_parent_functional_location(client, store):
    store.docs["AssetTreeRow"] = [TREE_ROW]
    [row] = client.get("/signal-mapping/asset-tree", headers=PLANNER).json()
    assert row["parentFunctionalLocation"] == "KV2-FJV-P03"
    assert row["areaLocation"] == "KV2-FJV"
    assert row["decommissioned"] is False


def test_plant_overview_is_for_the_planner_only(client):
    assert client.get("/signal-mapping/plants", headers=OT_ENGINEER).status_code == 403
    assert client.get("/signal-mapping/asset-tree", params={"assetId": "x"}, headers=PLANNER).status_code == 400
