"""Slice ItAssets: GET /signal-mapping/assets and /signal-mapping/asset-detail/{assetId}."""

from conftest import OT_ENGINEER, PLANNER

ASSET = "a3c7e2b0-5d4f-4c11-8e7a-2f9b3c4d5e01"
ASSETS_ROW = {"AssetId": ASSET, "AssetNumber": "10023417", "AssetName": "DH pump 3 motor",
              "FunctionalLocation": "KV2-FJV-P03-M", "AssetClass": "MOTOR", "PlantCode": "KV2", "Decommissioned": False}
DETAIL_ROW = {"AssetId": ASSET, "AssetNumber": "10023417", "AssetName": "DH pump 3 motor",
              "FunctionalLocation": "KV2-FJV-P03-M", "AssetClass": "MOTOR", "PlantCode": "KV2",
              "RegisteredOn": "2019-04-02", "DecommissionedOn": None}


def test_assets(client, store):
    store.docs["AssetsRow"] = [ASSETS_ROW]
    r = client.get("/signal-mapping/assets", params={"assetId": ASSET}, headers=OT_ENGINEER)
    assert r.json() == [{"assetId": ASSET, "assetNumber": "10023417", "assetName": "DH pump 3 motor",
                         "functionalLocation": "KV2-FJV-P03-M", "assetClass": "MOTOR", "plantCode": "KV2",
                         "decommissioned": False}]


def test_assets_refuses_a_bad_filter_and_a_planner(client):
    assert client.get("/signal-mapping/assets", params={"assetId": "1"}, headers=OT_ENGINEER).status_code == 400
    assert client.get("/signal-mapping/assets", headers=PLANNER).status_code == 403


def test_asset_detail_keeps_the_date_as_stored(client, store):
    store.docs["AssetDetailRow"] = [DETAIL_ROW]
    r = client.get(f"/signal-mapping/asset-detail/{ASSET}", headers=OT_ENGINEER)
    assert r.json()["registeredOn"] == "2019-04-02"
    assert r.json()["decommissionedOn"] is None


def test_asset_detail_404(client):
    assert client.get(f"/signal-mapping/asset-detail/{ASSET}", headers=OT_ENGINEER).status_code == 404
