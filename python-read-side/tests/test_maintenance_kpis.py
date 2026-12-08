"""Slice MaintenanceKpis: GET /maintenance/maintenance-counts (a global view) and /maintenance/work-request-kpi-rows."""

from conftest import OT_ENGINEER, PLANNER

REQUEST = "0b1c2d3e-4f50-4a61-8b72-c3d4e5f60718"
ASSET = "a3c7e2b0-5d4f-4c11-8e7a-2f9b3c4d5e01"
KPI_ROW = {"WorkRequestId": REQUEST, "AssetId": ASSET, "PlantCode": "KV2", "AreaLocation": "KV2-FJV", "Priority": 1,
           "ObservedAt": "2026-12-03T06:42:10Z", "OpenedAt": "2026-12-03T06:42:12Z", "Open": False,
           "WaitingOnErp": False, "WorkOrderCreatedAt": "2026-12-03T06:50:30Z", "ClosedAt": "2026-12-03T08:12:10Z",
           "MinutesToWorkOrder": 8, "MinutesToClose": 90}


def test_counts_before_the_first_work_request_are_zero_not_404(client, store):
    r = client.get("/maintenance/maintenance-counts", headers=PLANNER)
    assert r.status_code == 200
    assert r.json() == {"id": "MaintenanceCounts", "openWorkRequests": 0, "closedWorkRequests": 0}
    assert store.calls[-1] == ("load_key", "MaintenanceCountsRow", "MaintenanceCounts")


def test_counts_read_the_one_row(client, store):
    store.docs["MaintenanceCountsRow"] = [{"Id": "MaintenanceCounts", "OpenWorkRequests": 3, "ClosedWorkRequests": 7}]
    assert client.get("/maintenance/maintenance-counts", headers=PLANNER).json() == {
        "id": "MaintenanceCounts", "openWorkRequests": 3, "closedWorkRequests": 7}


def test_kpi_rows_keep_the_minutes(client, store):
    store.docs["WorkRequestKpiRowsRow"] = [KPI_ROW, KPI_ROW | {"WorkRequestId": ASSET, "MinutesToClose": None}]
    rows = client.get("/maintenance/work-request-kpi-rows", params={"workRequestId": REQUEST}, headers=PLANNER).json()
    assert len(rows) == 1
    assert rows[0]["minutesToWorkOrder"] == 8
    assert rows[0]["minutesToClose"] == 90
    assert rows[0]["waitingOnErp"] is False


def test_kpis_are_for_the_planner_only(client):
    assert client.get("/maintenance/maintenance-counts", headers=OT_ENGINEER).status_code == 403
    assert client.get("/maintenance/work-request-kpi-rows", params={"assetId": "1"}, headers=PLANNER).status_code == 400
