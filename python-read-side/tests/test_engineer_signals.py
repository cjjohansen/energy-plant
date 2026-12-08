"""Slice EngineerSignals: GET /maintenance/signals-for-engineer and /maintenance/signal-detail-for-engineer/{signalId}."""

from conftest import OT_ENGINEER, PLANNER

SIGNAL = "5e2a1c7b-3f4d-4a6e-9b8c-7d6e5f4a3b02"
SIGNALS_ROW = {"SignalId": SIGNAL, "SignalKind": "alarm", "TagName": "KV2.P03.VT301", "ProblemCode": "HIHI",
               "Priority": 1, "Title": "DH pump 3 vibration very high", "ObservedAt": "2026-12-03T06:42:10Z",
               "Outcome": "opened a work request", "AssetNumber": "10023417"}
DETAIL_ROW = {"SignalId": SIGNAL, "SignalKind": "alarm", "SourceRef": "SCADA-KV2-884213", "TagName": "KV2.P03.VT301",
              "ProblemCode": "HIHI", "Priority": 1, "Title": "DH pump 3 vibration very high",
              "ObservedAt": "2026-12-03T06:42:10Z", "ReceivedAt": "2026-12-03T06:42:11Z", "MeasuredValue": 11.2,
              "Unit": "mm/s", "LimitValue": 9.0, "SeverityZone": None, "Recommendation": None, "Analyst": None,
              "Outcome": "opened a work request", "DismissReason": None,
              "OpenedWorkRequestId": "c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e01", "JoinedWorkRequestId": None,
              "ReturnedToNormalAt": "2026-12-03T07:55:00Z", "ReturnedToNormalValue": 6.4}


def test_signals_for_engineer(client, store):
    store.docs["SignalsForEngineerRow"] = [SIGNALS_ROW]
    r = client.get("/maintenance/signals-for-engineer", params={"signalId": SIGNAL}, headers=OT_ENGINEER)
    assert r.json() == [{"signalId": SIGNAL, "signalKind": "alarm", "tagName": "KV2.P03.VT301", "problemCode": "HIHI",
                         "priority": 1, "title": "DH pump 3 vibration very high",
                         "observedAt": "2026-12-03T06:42:10Z", "outcome": "opened a work request",
                         "assetNumber": "10023417"}]


def test_signals_for_engineer_errors(client):
    assert client.get("/maintenance/signals-for-engineer", params={"signalId": "no"}, headers=OT_ENGINEER).status_code == 400
    assert client.get("/maintenance/signals-for-engineer", headers=PLANNER).status_code == 403
    assert client.get("/maintenance/signals-for-engineer").status_code == 401


def test_signal_detail_for_engineer_shows_the_return_to_normal(client, store):
    store.docs["SignalDetailForEngineerRow"] = [DETAIL_ROW]
    body = client.get(f"/maintenance/signal-detail-for-engineer/{SIGNAL}", headers=OT_ENGINEER).json()
    assert body["returnedToNormalAt"] == "2026-12-03T07:55:00Z"
    assert body["returnedToNormalValue"] == 6.4
    assert len(body) == 21


def test_signal_detail_for_engineer_404(client):
    assert client.get(f"/maintenance/signal-detail-for-engineer/{SIGNAL}", headers=OT_ENGINEER).status_code == 404
