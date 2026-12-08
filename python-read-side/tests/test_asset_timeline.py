"""Slices AssetTimeline and AssetMappingChanges: the three lists the asset timeline merges in time order."""

from conftest import OT_ENGINEER, PLANNER

ASSET = "a3c7e2b0-5d4f-4c11-8e7a-2f9b3c4d5e01"
OTHER_ASSET = "a3c7e2b0-5d4f-4c11-8e7a-2f9b3c4d5e02"
REQUEST = "0b1c2d3e-4f50-4a61-8b72-c3d4e5f60718"
SIGNAL = "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d"
TAG = "11111111-2222-4333-8444-555555555555"
CHANGE = "66666666-7777-4888-8999-aaaaaaaaaaaa"

STEPS_ROW = {"WorkRequestId": REQUEST, "AssetId": ASSET, "AssetNumber": "10023417", "TagName": "KV2.P03.VT301",
             "ProblemCode": "HIHI", "Priority": 1, "Title": "DH pump 3 vibration very high", "SignalKind": "alarm",
             "ObservedAt": "2026-12-03T06:42:10Z", "OpenedAt": "2026-12-03T06:42:12Z", "WorkOrderNumber": "4100023451",
             "WorkOrderCreatedAt": "2026-12-03T06:50:30Z", "SentAgainAt": None, "SentThirdTimeAt": None,
             "FailedAt": None, "DeclinedAt": None, "DeclineReason": None, "RetriedAt": None, "WithdrawnAt": None,
             "WithdrawReason": None, "ClosedAt": None, "ClosingText": None}
SIGNAL_ROW = {"SignalId": SIGNAL, "AssetId": ASSET, "WorkRequestId": REQUEST, "TagName": "KV2.P03.VT301",
              "ProblemCode": "HIHI", "Outcome": "opened a work request", "TriagedAt": "2026-12-03T06:42:12Z",
              "Title": "DH pump 3 vibration very high", "ObservedAt": "2026-12-03T06:42:10Z", "ReturnedToNormalAt": None}
CHANGE_ROW = {"ChangeId": CHANGE, "AssetId": ASSET, "AssetNumber": "10023417", "TagId": TAG, "TagName": "KV2.P03.VT301",
              "Change": "mapped", "ChangedBy": "mette.holm@strandvig.dk", "ChangedAt": "2026-12-01T09:00:00Z",
              "Reason": None}


def test_work_request_steps_filtered_by_asset(client, store):
    store.docs["AssetWorkRequestStepsRow"] = [STEPS_ROW, STEPS_ROW | {"WorkRequestId": SIGNAL, "AssetId": OTHER_ASSET}]
    rows = client.get("/maintenance/asset-work-request-steps", params={"assetId": ASSET}, headers=PLANNER).json()
    assert [r["workRequestId"] for r in rows] == [REQUEST]
    assert rows[0]["workOrderNumber"] == "4100023451"
    assert rows[0]["closedAt"] is None


def test_asset_signals_filtered_by_work_request(client, store):
    store.docs["AssetSignalsRow"] = [SIGNAL_ROW]
    rows = client.get("/maintenance/asset-signals", params={"workRequestId": REQUEST}, headers=PLANNER).json()
    assert rows == [{"signalId": SIGNAL, "assetId": ASSET, "workRequestId": REQUEST, "tagName": "KV2.P03.VT301",
                     "problemCode": "HIHI", "outcome": "opened a work request", "triagedAt": "2026-12-03T06:42:12Z",
                     "title": "DH pump 3 vibration very high", "observedAt": "2026-12-03T06:42:10Z",
                     "returnedToNormalAt": None}]


def test_mapping_changes_of_an_asset(client, store):
    store.docs["MappingChangesOfAssetsRow"] = [CHANGE_ROW]
    rows = client.get("/signal-mapping/mapping-changes-of-assets", params={"assetId": ASSET, "tagId": TAG},
                      headers=PLANNER).json()
    assert rows[0]["change"] == "mapped"
    assert rows[0]["reason"] is None


def test_the_timeline_is_for_the_planner_only(client):
    for path in ("/maintenance/asset-work-request-steps", "/maintenance/asset-signals",
                 "/signal-mapping/mapping-changes-of-assets"):
        assert client.get(path, headers=OT_ENGINEER).status_code == 403
        assert client.get(path, params={"assetId": "nope"}, headers=PLANNER).status_code == 400
