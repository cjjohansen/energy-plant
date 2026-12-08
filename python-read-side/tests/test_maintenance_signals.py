"""Slice MaintenanceSignals: GET /maintenance/signals and /maintenance/signal-detail/{signalId}."""

from conftest import OT_ENGINEER, PLANNER

SIGNAL = "5e2a1c7b-3f4d-4a6e-9b8c-7d6e5f4a3b01"
SIGNALS_ROW = {"SignalId": SIGNAL, "SignalKind": "alarm", "TagName": "KV2.P03.VT301", "ProblemCode": "HIHI",
               "Priority": 1, "Title": "DH pump 3 vibration very high", "ObservedAt": "2026-12-03T06:42:10Z",
               "Outcome": "opened a work request", "AssetNumber": "10023417"}
DETAIL_ROW = {"SignalId": SIGNAL, "SignalKind": "alarm", "SourceRef": "SCADA-KV2-884213", "TagName": "KV2.P03.VT301",
              "ProblemCode": "HIHI", "Priority": 1, "Title": "DH pump 3 vibration very high",
              "ObservedAt": "2026-12-03T06:42:10Z", "ReceivedAt": "2026-12-03T06:42:11Z", "MeasuredValue": 11.2,
              "Unit": "mm/s", "LimitValue": 9.0, "SeverityZone": None, "Recommendation": None, "Analyst": None,
              "Outcome": "waiting for triage", "DismissReason": None, "OpenedWorkRequestId": None,
              "JoinedWorkRequestId": None}


def test_signals(client, store):
    store.docs["SignalsRow"] = [SIGNALS_ROW]
    r = client.get("/maintenance/signals", headers=PLANNER)
    assert r.json() == [{"signalId": SIGNAL, "signalKind": "alarm", "tagName": "KV2.P03.VT301", "problemCode": "HIHI",
                         "priority": 1, "title": "DH pump 3 vibration very high",
                         "observedAt": "2026-12-03T06:42:10Z", "outcome": "opened a work request",
                         "assetNumber": "10023417"}]


def test_signals_filter_and_errors(client, store):
    store.docs["SignalsRow"] = [SIGNALS_ROW]
    assert client.get("/maintenance/signals", params={"signalId": SIGNAL}, headers=PLANNER).json()[0]["signalId"] == SIGNAL
    assert client.get("/maintenance/signals", params={"signalId": "nope"}, headers=PLANNER).status_code == 400
    assert client.get("/maintenance/signals", headers=OT_ENGINEER).status_code == 403


def test_signal_detail_keeps_numbers_and_nulls(client, store):
    store.docs["SignalDetailRow"] = [DETAIL_ROW]
    body = client.get(f"/maintenance/signal-detail/{SIGNAL}", headers=PLANNER).json()
    assert body["measuredValue"] == 11.2
    assert body["limitValue"] == 9.0
    assert body["severityZone"] is None
    assert len(body) == 21


def test_signal_detail_404(client):
    assert client.get(f"/maintenance/signal-detail/{SIGNAL}", headers=PLANNER).status_code == 404
