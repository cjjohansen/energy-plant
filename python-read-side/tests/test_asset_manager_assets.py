"""Slice AssetManagerAssets: GET /signal-mapping/assets-for-asset-manager and /signal-mapping/asset-detail-for-asset-manager/{assetId}."""

import pytest

from conftest import ASSET_MANAGER, OT_ENGINEER

ASSET = "a3c7e2b0-5d4f-4c11-8e7a-2f9b3c4d5e03"
ASSETS_ROW = {"AssetId": ASSET, "AssetNumber": "10011890", "AssetName": "Old DH pump 2 motor",
              "FunctionalLocation": "KV2-FJV-P02-M", "AssetClass": "MOTOR", "PlantCode": "KV2", "Decommissioned": True}
DETAIL_ROW = {"AssetId": ASSET, "AssetNumber": "10011890", "AssetName": "Old DH pump 2 motor",
              "FunctionalLocation": "KV2-FJV-P02-M", "AssetClass": "MOTOR", "PlantCode": "KV2",
              "RegisteredOn": "2012-05-14", "DecommissionedOn": "2027-02-15"}

# (route suffix, C# name suffix, the role's headers, a role the route refuses)
COPIES = [
    ("asset-manager", "AssetManager", ASSET_MANAGER, OT_ENGINEER),
]


@pytest.mark.parametrize("suffix,name,headers,wrong", COPIES, ids=[c[1] for c in COPIES])
def test_assets_copy(client, store, suffix, name, headers, wrong):
    store.docs[f"AssetsFor{name}Row"] = [ASSETS_ROW]
    r = client.get(f"/signal-mapping/assets-for-{suffix}", params={"assetId": ASSET}, headers=headers)
    assert r.json() == [{"assetId": ASSET, "assetNumber": "10011890", "assetName": "Old DH pump 2 motor",
                         "functionalLocation": "KV2-FJV-P02-M", "assetClass": "MOTOR", "plantCode": "KV2",
                         "decommissioned": True}]
    assert store.calls[-1][1] == f"AssetsFor{name}Row"
    assert client.get(f"/signal-mapping/assets-for-{suffix}", params={"assetId": "1"}, headers=headers).status_code == 400
    assert client.get(f"/signal-mapping/assets-for-{suffix}", headers=wrong).status_code == 403
    assert client.get(f"/signal-mapping/assets-for-{suffix}").status_code == 401


@pytest.mark.parametrize("suffix,name,headers,wrong", COPIES, ids=[c[1] for c in COPIES])
def test_asset_detail_copy(client, store, suffix, name, headers, wrong):
    path = f"/signal-mapping/asset-detail-for-{suffix}/{ASSET}"
    assert client.get(path, headers=headers).status_code == 404
    store.docs[f"AssetDetailFor{name}Row"] = [DETAIL_ROW]
    body = client.get(path, headers=headers).json()
    assert body["registeredOn"] == "2012-05-14"
    assert body["decommissionedOn"] == "2027-02-15"
    assert client.get(path, headers=wrong).status_code == 403
