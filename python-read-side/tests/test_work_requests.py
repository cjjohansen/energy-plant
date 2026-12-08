"""Slice WorkRequests: GET /maintenance/work-request-rows and /maintenance/work-request-detail/{workRequestId}."""

from conftest import OT_ENGINEER, PLANNER

REQUEST = "c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e01"
SIGNAL = "5e2a1c7b-3f4d-4a6e-9b8c-7d6e5f4a3b01"
ROWS_ROW = {"WorkRequestId": REQUEST, "AssetNumber": "10023417", "FunctionalLocation": "KV2-FJV-P03-M",
            "TagName": "KV2.P03.VT301", "ProblemCode": "HIHI", "Priority": 1, "Title": "DH pump 3 vibration very high",
            "OpenedAt": "2026-12-03T06:42:12Z", "Occurrences": 2, "Attempt": 1, "Status": "waiting for the ERP",
            "WorkOrderNumber": None}
DETAIL_ROW = {**{k: v for k, v in ROWS_ROW.items()}, "SignalId": SIGNAL, "SignalKind": "alarm",
              "ObservedAt": "2026-12-03T06:42:10Z", "PlannerGroup": None, "DeclineReason": None,
              "WithdrawReason": None, "ClosingText": None, "ClosedWorkOrderNumber": None, "ErpClosedAt": None}


def test_work_request_rows(client, store):
    store.docs["WorkRequestRowsRow"] = [ROWS_ROW]
    body = client.get("/maintenance/work-request-rows", headers=PLANNER).json()
    assert body[0]["workRequestId"] == REQUEST
    assert body[0]["occurrences"] == 2
    assert body[0]["workOrderNumber"] is None
    assert len(body[0]) == 13


def test_work_request_rows_filter_and_errors(client, store):
    store.docs["WorkRequestRowsRow"] = [ROWS_ROW]
    assert client.get("/maintenance/work-request-rows", params={"workRequestId": SIGNAL}, headers=PLANNER).json() == []
    assert client.get("/maintenance/work-request-rows", params={"workRequestId": "1-2"}, headers=PLANNER).status_code == 400
    assert client.get("/maintenance/work-request-rows", headers=OT_ENGINEER).status_code == 403


def test_work_request_detail(client, store):
    store.docs["WorkRequestDetailRow"] = [DETAIL_ROW]
    body = client.get(f"/maintenance/work-request-detail/{REQUEST}", headers=PLANNER).json()
    assert body["signalId"] == SIGNAL
    assert body["erpClosedAt"] is None
    assert len(body) == 23


def test_work_request_detail_404(client):
    assert client.get(f"/maintenance/work-request-detail/{REQUEST}", headers=PLANNER).status_code == 404
