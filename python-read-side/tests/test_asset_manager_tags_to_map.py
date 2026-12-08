"""Slice AssetManagerTagsToMap: GET /signal-mapping/tags-without-asset-for-asset-manager."""

from conftest import ASSET_MANAGER, OT_ENGINEER

TAG = "6f1d2a4e-0c1b-4d39-9a51-0b6a0a8b1d04"
ROW = {"TagId": TAG, "TagName": "KV2.K01.TT205", "PlantCode": "KV2", "WaitingSince": "2026-11-20T10:05:02Z"}
PATH = "/signal-mapping/tags-without-asset-for-asset-manager"


def test_tags_without_asset_for_asset_manager(client, store):
    store.docs["TagsWithoutAssetForAssetManagerRow"] = [ROW]
    r = client.get(PATH, params={"tagId": TAG}, headers=ASSET_MANAGER)
    assert r.json() == [{"tagId": TAG, "tagName": "KV2.K01.TT205", "plantCode": "KV2",
                         "waitingSince": "2026-11-20T10:05:02Z"}]


def test_tags_without_asset_for_asset_manager_errors(client):
    assert client.get(PATH, params={"tagId": "x"}, headers=ASSET_MANAGER).status_code == 400
    assert client.get(PATH, headers=OT_ENGINEER).status_code == 403
    assert client.get(PATH).status_code == 401
