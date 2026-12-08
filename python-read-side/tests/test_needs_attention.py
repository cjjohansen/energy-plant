"""Slice NeedsAttention: GET /maintenance/failed-work-requests."""

from conftest import OT_ENGINEER, PLANNER

REQUEST = "c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e02"
ROW = {"WorkRequestId": REQUEST, "TagName": "KV2.P03.VT301", "ProblemCode": "HIHI", "AssetNumber": "10023417",
       "Why": "Equipment 10023417 is blocked for maintenance orders.", "ReasonCode": "ASSET-BLOCKED",
       "Since": "2026-12-03T06:51:01Z"}


def test_failed_work_requests(client, store):
    store.docs["FailedWorkRequestsRow"] = [ROW]
    r = client.get("/maintenance/failed-work-requests", params={"workRequestId": REQUEST}, headers=PLANNER)
    assert r.json() == [{"workRequestId": REQUEST, "tagName": "KV2.P03.VT301", "problemCode": "HIHI",
                         "assetNumber": "10023417", "why": "Equipment 10023417 is blocked for maintenance orders.",
                         "reasonCode": "ASSET-BLOCKED", "since": "2026-12-03T06:51:01Z"}]


def test_failed_work_requests_errors(client):
    assert client.get("/maintenance/failed-work-requests", params={"workRequestId": "z"}, headers=PLANNER).status_code == 400
    assert client.get("/maintenance/failed-work-requests", headers=OT_ENGINEER).status_code == 403
    assert client.get("/maintenance/failed-work-requests").status_code == 401


PARKED = "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c02"
PARKED_ROW = {"SignalId": PARKED, "TagName": "KV2.K01.TT205", "ProblemCode": "HI", "Priority": 3,
              "Title": "Boiler 1 flue gas temperature high", "SignalKind": "alarm",
              "ObservedAt": "2026-12-04T22:15:00Z", "ParkedAt": "2026-12-04T22:15:02Z"}


def test_parked_signals_for_planner(client, store):
    store.docs["ParkedSignalsForPlannerRow"] = [PARKED_ROW]
    r = client.get("/maintenance/parked-signals-for-planner", params={"signalId": PARKED}, headers=PLANNER)
    assert r.json() == [{"signalId": PARKED, "tagName": "KV2.K01.TT205", "problemCode": "HI", "priority": 3,
                         "title": "Boiler 1 flue gas temperature high", "signalKind": "alarm",
                         "observedAt": "2026-12-04T22:15:00Z", "parkedAt": "2026-12-04T22:15:02Z"}]
    assert store.calls[-1][1] == "ParkedSignalsForPlannerRow"


def test_parked_signals_for_planner_errors(client):
    assert client.get("/maintenance/parked-signals-for-planner", params={"signalId": "?"}, headers=PLANNER).status_code == 400
    assert client.get("/maintenance/parked-signals-for-planner", headers=OT_ENGINEER).status_code == 403
