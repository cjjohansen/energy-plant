"""Slice EngineerNeedsAttention: GET /maintenance/failed-work-requests-for-engineer (read only for the control engineer)."""

from conftest import ASSET_MANAGER, OT_ENGINEER, PLANNER

REQUEST = "c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e03"
ROW = {"WorkRequestId": REQUEST, "TagName": "KV2.P03.VT301", "ProblemCode": "HIHI", "AssetNumber": "10023417",
       "Why": "The ERP did not answer after three sends.", "ReasonCode": None, "Since": "2026-12-03T07:12:12Z"}
PATH = "/maintenance/failed-work-requests-for-engineer"


def test_failed_work_requests_for_engineer(client, store):
    store.docs["FailedWorkRequestsForEngineerRow"] = [ROW]
    r = client.get(PATH, params={"workRequestId": REQUEST}, headers=OT_ENGINEER)
    assert r.json() == [{"workRequestId": REQUEST, "tagName": "KV2.P03.VT301", "problemCode": "HIHI",
                         "assetNumber": "10023417", "why": "The ERP did not answer after three sends.",
                         "reasonCode": None, "since": "2026-12-03T07:12:12Z"}]


def test_failed_work_requests_for_engineer_errors(client):
    assert client.get(PATH, params={"workRequestId": "z"}, headers=OT_ENGINEER).status_code == 400
    assert client.get(PATH, headers=PLANNER).status_code == 403
    assert client.get(PATH, headers=ASSET_MANAGER).status_code == 403
    assert client.get(PATH).status_code == 401
