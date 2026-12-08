"""Slice ParkedSignalList: GET /maintenance/parked-signals."""

from conftest import OT_ENGINEER, PLANNER

SIGNAL = "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c01"
ROW = {"SignalId": SIGNAL, "TagName": "KV2.K01.TT205", "ProblemCode": "HI", "Priority": 3,
       "Title": "Boiler 1 flue gas temperature high", "SignalKind": "alarm", "ObservedAt": "2026-12-04T22:15:00Z",
       "ParkedAt": "2026-12-04T22:15:02Z"}


def test_parked_signals(client, store):
    store.docs["ParkedSignalsRow"] = [ROW]
    r = client.get("/maintenance/parked-signals", params={"signalId": SIGNAL}, headers=OT_ENGINEER)
    assert r.json() == [{"signalId": SIGNAL, "tagName": "KV2.K01.TT205", "problemCode": "HI", "priority": 3,
                         "title": "Boiler 1 flue gas temperature high", "signalKind": "alarm",
                         "observedAt": "2026-12-04T22:15:00Z", "parkedAt": "2026-12-04T22:15:02Z"}]


def test_parked_signals_is_for_the_ot_engineer(client):
    assert client.get("/maintenance/parked-signals", headers=PLANNER).status_code == 403
    assert client.get("/maintenance/parked-signals", params={"signalId": "?"}, headers=OT_ENGINEER).status_code == 400
