"""Slice OtTags: GET /signal-mapping/tags, /signal-mapping/mapped-asset-status, /signal-mapping/tag-detail/{tagId}."""

from conftest import OT_ENGINEER, PLANNER

TAG = "6f1d2a4e-0c1b-4d39-9a51-0b6a0a8b1d01"
OTHER_TAG = "6f1d2a4e-0c1b-4d39-9a51-0b6a0a8b1d02"
ASSET = "a3c7e2b0-5d4f-4c11-8e7a-2f9b3c4d5e01"

TAGS_ROW = {
    "TagId": TAG, "TagName": "KV2.P03.VT301", "TagDescription": "DH pump 3 motor bearing vibration, drive end",
    "EngineeringUnit": "mm/s", "PlantCode": "KV2", "Mapped": True, "AssetId": ASSET, "AssetNumber": "10023417",
    "AssetName": "DH pump 3 motor",
}
UNMAPPED_TAGS_ROW = {
    "TagId": OTHER_TAG, "TagName": "KV2.K01.TT205", "TagDescription": "Boiler 1 flue gas temperature",
    "EngineeringUnit": "degC", "PlantCode": "KV2", "Mapped": False, "AssetId": None, "AssetNumber": None,
    "AssetName": None,
}
TAG_DETAIL_ROW = {
    "TagId": TAG, "TagName": "KV2.P03.VT301", "TagDescription": "DH pump 3 motor bearing vibration, drive end",
    "EngineeringUnit": "mm/s", "PlantCode": "KV2", "ConfiguredAt": "2026-11-20T10:05:00Z", "Mapped": True,
    "AssetNumber": "10023417", "AssetName": "DH pump 3 motor", "FunctionalLocation": "KV2-FJV-P03-M",
    "MappedBy": "mette.holm@strandvig.dk", "MappedAt": "2026-11-21T09:30:00Z",
    "Note": "Sensor sits on the motor, not on the pump casing.", "UnmapReason": None, "UnmappedBy": None,
    "UnmappedAt": None,
}


def test_tags_lists_every_row_in_camel_case(client, store):
    store.docs["TagsRow"] = [TAGS_ROW, UNMAPPED_TAGS_ROW]
    r = client.get("/signal-mapping/tags", headers=OT_ENGINEER)
    assert r.status_code == 200
    assert r.json()[0] == {
        "tagId": TAG, "tagName": "KV2.P03.VT301", "tagDescription": "DH pump 3 motor bearing vibration, drive end",
        "engineeringUnit": "mm/s", "plantCode": "KV2", "mapped": True, "assetId": ASSET, "assetNumber": "10023417",
        "assetName": "DH pump 3 motor",
    }
    assert r.json()[1]["assetId"] is None


def test_tags_filters_by_tag_and_asset(client, store):
    store.docs["TagsRow"] = [TAGS_ROW, UNMAPPED_TAGS_ROW]
    r = client.get("/signal-mapping/tags", params={"assetId": ASSET}, headers=OT_ENGINEER)
    assert [row["tagId"] for row in r.json()] == [TAG]
    assert set(store.calls[-1][2]) == {"AssetId"}
    r = client.get("/signal-mapping/tags", params={"tagId": OTHER_TAG, "assetId": ASSET}, headers=OT_ENGINEER)
    assert r.json() == []


def test_tags_refuses_a_filter_that_is_not_a_uuid(client):
    r = client.get("/signal-mapping/tags", params={"assetId": "pump-3"}, headers=OT_ENGINEER)
    assert r.status_code == 400
    assert r.headers["content-type"] == "application/problem+json"
    assert "assetId" in r.json()["detail"]


def test_tags_needs_the_ot_engineer_role(client):
    assert client.get("/signal-mapping/tags").status_code == 401
    assert client.get("/signal-mapping/tags", headers=PLANNER).status_code == 403


def test_mapped_asset_status(client, store):
    store.docs["MappedAssetStatusRow"] = [{"AssetId": ASSET, "AssetNumber": "10023417", "Decommissioned": True}]
    r = client.get("/signal-mapping/mapped-asset-status", params={"assetId": ASSET}, headers=OT_ENGINEER)
    assert r.json() == [{"assetId": ASSET, "assetNumber": "10023417", "decommissioned": True}]


def test_tag_detail_returns_one_row(client, store):
    store.docs["TagDetailRow"] = [TAG_DETAIL_ROW]
    r = client.get(f"/signal-mapping/tag-detail/{TAG}", headers=OT_ENGINEER)
    assert r.status_code == 200
    body = r.json()
    assert body["configuredAt"] == "2026-11-20T10:05:00Z"
    assert body["unmappedAt"] is None
    assert len(body) == 19


def test_tag_detail_answers_404_with_no_body(client, store):
    r = client.get(f"/signal-mapping/tag-detail/{OTHER_TAG}", headers=OT_ENGINEER)
    assert r.status_code == 404
    assert r.content == b""
    assert client.get("/signal-mapping/tag-detail/not-a-uuid", headers=OT_ENGINEER).status_code == 404
