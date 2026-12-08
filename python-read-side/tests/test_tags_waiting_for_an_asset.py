"""Slice TagsWaitingForAnAsset: GET /signal-mapping/tags-without-asset."""

from conftest import OT_ENGINEER, PLANNER

TAG = "0b7e6c1a-2d3f-4e5a-8b9c-1d2e3f4a5b01"
ROW = {"TagId": TAG, "TagName": "KV2.K01.TT205", "PlantCode": "KV2", "WaitingSince": "2026-11-20T10:05:02.5Z"}


def test_lists_the_tags_without_an_asset(client, store):
    store.docs["TagsWithoutAssetRow"] = [ROW]
    r = client.get("/signal-mapping/tags-without-asset", headers=OT_ENGINEER)
    assert r.json() == [{"tagId": TAG, "tagName": "KV2.K01.TT205", "plantCode": "KV2",
                         "waitingSince": "2026-11-20T10:05:02.5Z"}]


def test_filters_by_tag(client, store):
    store.docs["TagsWithoutAssetRow"] = [ROW]
    r = client.get("/signal-mapping/tags-without-asset", params={"tagId": "0b7e6c1a-2d3f-4e5a-8b9c-1d2e3f4a5b02"},
                   headers=OT_ENGINEER)
    assert r.json() == []


def test_refuses_a_bad_filter_and_a_caller_without_the_role(client):
    assert client.get("/signal-mapping/tags-without-asset", params={"tagId": "x"}, headers=OT_ENGINEER).status_code == 400
    assert client.get("/signal-mapping/tags-without-asset", headers=PLANNER).status_code == 403
    assert client.get("/signal-mapping/tags-without-asset").status_code == 401
