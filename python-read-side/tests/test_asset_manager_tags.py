"""Slice AssetManagerTags: GET /signal-mapping/tags-for-asset-manager, /signal-mapping/mapped-asset-status-for-asset-manager,
/signal-mapping/tag-detail-for-asset-manager/{tagId} and /signal-mapping/tag-mapping-changes."""

from conftest import ASSET_MANAGER, OT_ENGINEER, PLANNER

TAG = "6f1d2a4e-0c1b-4d39-9a51-0b6a0a8b1d03"
ASSET = "a3c7e2b0-5d4f-4c11-8e7a-2f9b3c4d5e03"
MAPPED = "0b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d01"
REMOVED = "0b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d02"

TAGS_ROW = {"TagId": TAG, "TagName": "KV2.P02.VT201", "TagDescription": "Old pump 2 motor vibration",
            "EngineeringUnit": "mm/s", "PlantCode": "KV2", "Mapped": False, "AssetId": None, "AssetNumber": None,
            "AssetName": None}
STATUS_ROW = {"AssetId": ASSET, "AssetNumber": "10011890", "Decommissioned": True}
DETAIL_ROW = {"TagId": TAG, "TagName": "KV2.P02.VT201", "TagDescription": "Old pump 2 motor vibration",
              "EngineeringUnit": "mm/s", "PlantCode": "KV2", "ConfiguredAt": "2026-11-20T10:05:00Z", "Mapped": False,
              "AssetNumber": None, "AssetName": None, "FunctionalLocation": None, "MappedBy": None, "MappedAt": None,
              "Note": None, "UnmapReason": None, "UnmappedBy": None, "UnmappedAt": None,
              "OutOfServiceUnmapReason": "Old pump 2 motor scrapped; the sensor went with it.",
              "OutOfServiceUnmappedBy": "karin.lund@strandvig.dk", "OutOfServiceUnmappedAt": "2027-02-16T09:00:00Z"}
CHANGE_ROWS = [
    {"ChangeId": MAPPED, "TagId": TAG, "TagName": "KV2.P02.VT201", "Change": "mapped", "AssetNumber": "10011890",
     "ChangedBy": "mette.holm@strandvig.dk", "ChangedAt": "2026-11-21T09:30:00Z",
     "Reason": "Sensor sits on the motor, not on the pump casing."},
    {"ChangeId": REMOVED, "TagId": TAG, "TagName": "KV2.P02.VT201", "Change": "removed by the asset manager",
     "AssetNumber": "10011890", "ChangedBy": "karin.lund@strandvig.dk", "ChangedAt": "2027-02-16T09:00:00Z",
     "Reason": None},
]


def test_tags_for_asset_manager(client, store):
    store.docs["TagsForAssetManagerRow"] = [TAGS_ROW]
    r = client.get("/signal-mapping/tags-for-asset-manager", params={"tagId": TAG}, headers=ASSET_MANAGER)
    assert r.json() == [{"tagId": TAG, "tagName": "KV2.P02.VT201", "tagDescription": "Old pump 2 motor vibration",
                         "engineeringUnit": "mm/s", "plantCode": "KV2", "mapped": False, "assetId": None,
                         "assetNumber": None, "assetName": None}]
    assert store.calls[-1][1] == "TagsForAssetManagerRow"


def test_tags_for_asset_manager_is_only_for_the_asset_manager(client):
    assert client.get("/signal-mapping/tags-for-asset-manager", headers=OT_ENGINEER).status_code == 403
    assert client.get("/signal-mapping/tags-for-asset-manager", headers=PLANNER).status_code == 403
    assert client.get("/signal-mapping/tags-for-asset-manager").status_code == 401
    assert client.get("/signal-mapping/tags-for-asset-manager", params={"assetId": "x"},
                      headers=ASSET_MANAGER).status_code == 400


def test_mapped_asset_status_for_asset_manager(client, store):
    store.docs["MappedAssetStatusForAssetManagerRow"] = [STATUS_ROW]
    r = client.get("/signal-mapping/mapped-asset-status-for-asset-manager", headers=ASSET_MANAGER)
    assert r.json() == [{"assetId": ASSET, "assetNumber": "10011890", "decommissioned": True}]


def test_tag_detail_for_asset_manager_shows_the_removal(client, store):
    store.docs["TagDetailForAssetManagerRow"] = [DETAIL_ROW]
    body = client.get(f"/signal-mapping/tag-detail-for-asset-manager/{TAG}", headers=ASSET_MANAGER).json()
    assert body["outOfServiceUnmappedBy"] == "karin.lund@strandvig.dk"
    assert body["outOfServiceUnmappedAt"] == "2027-02-16T09:00:00Z"
    assert body["unmappedBy"] is None
    assert len(body) == 19


def test_tag_detail_for_asset_manager_404(client):
    assert client.get(f"/signal-mapping/tag-detail-for-asset-manager/{TAG}", headers=ASSET_MANAGER).status_code == 404


def test_tag_mapping_changes_filters_by_change_and_tag(client, store):
    store.docs["TagMappingChangesRow"] = CHANGE_ROWS
    all_rows = client.get("/signal-mapping/tag-mapping-changes", params={"tagId": TAG}, headers=ASSET_MANAGER).json()
    assert [r["changeId"] for r in all_rows] == [MAPPED, REMOVED]
    one = client.get("/signal-mapping/tag-mapping-changes", params={"changeId": REMOVED}, headers=ASSET_MANAGER).json()
    assert one == [{"changeId": REMOVED, "tagId": TAG, "tagName": "KV2.P02.VT201",
                    "change": "removed by the asset manager", "assetNumber": "10011890",
                    "changedBy": "karin.lund@strandvig.dk", "changedAt": "2027-02-16T09:00:00Z", "reason": None}]


def test_tag_mapping_changes_errors(client):
    assert client.get("/signal-mapping/tag-mapping-changes", params={"changeId": "1"},
                      headers=ASSET_MANAGER).status_code == 400
    assert client.get("/signal-mapping/tag-mapping-changes", headers=OT_ENGINEER).status_code == 403
