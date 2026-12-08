"""Query slice MaintenanceKpis (context Maintenance): a planner sees the KPI tiles (screen KpiPanel). Views
MaintenanceCounts (a global view: one row for the whole context) and WorkRequestKpiRows (one row per work request;
the screen counts per plant and area, backlog age and the means). Role: maintenance-planner.
C#: app/src/Maintenance/MaintenanceKpis/MaintenanceKpis.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import MAINTENANCE_PLANNER, require_role
from ..models import MaintenanceCountsRow, WorkRequestKpiRowsRow
from ..store import View
from ._common import LIST_ERRORS, Store, filters, uuid_query

MAINTENANCE_COUNTS = View("MaintenanceCountsRow", "Id")
MAINTENANCE_COUNTS_KEY = "MaintenanceCounts"  # the identity of the one row, as the C# app loads it
WORK_REQUEST_KPI_ROWS = View("WorkRequestKpiRowsRow", "WorkRequestId")

GLOBAL_ERRORS = {401: LIST_ERRORS[401], 403: LIST_ERRORS[403]}

router = APIRouter(tags=["Maintenance"], dependencies=[Depends(require_role(MAINTENANCE_PLANNER))])


@router.get("/maintenance/maintenance-counts", operation_id="MaintenanceCounts", response_model=MaintenanceCountsRow,
            responses=GLOBAL_ERRORS, summary="The tiles that count over all plants.")
def maintenance_counts(store: Store):
    # Before the first work request the C# app answers a row of zeros, not 404.
    row = store.load_key(MAINTENANCE_COUNTS, MAINTENANCE_COUNTS_KEY)
    if row is None:
        return MaintenanceCountsRow(id=MAINTENANCE_COUNTS_KEY, open_work_requests=0, closed_work_requests=0)
    return MaintenanceCountsRow.model_validate(row)


@router.get("/maintenance/work-request-kpi-rows", operation_id="WorkRequestKpiRows",
            response_model=list[WorkRequestKpiRowsRow], responses=LIST_ERRORS, summary="List the WorkRequestKpiRows rows.")
def work_request_kpi_rows(store: Store, work_request_id: str | None = uuid_query("workRequestId"),
                          asset_id: str | None = uuid_query("assetId")):
    rows = store.list(WORK_REQUEST_KPI_ROWS, filters(WorkRequestId=("workRequestId", work_request_id),
                                                     AssetId=("assetId", asset_id)))
    return [WorkRequestKpiRowsRow.model_validate(r) for r in rows]
