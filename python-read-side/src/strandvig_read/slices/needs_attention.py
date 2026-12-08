"""Query slice NeedsAttention (context Maintenance): a planner sees the work requests the ERP declined or did not
answer, and the parked signals the planner may retry (screen S9; card emf-zh56e.19, question 3). Views
FailedWorkRequests and ParkedSignalsForPlanner. Role: maintenance-planner.
C#: app/src/Maintenance/NeedsAttention/NeedsAttention.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import MAINTENANCE_PLANNER, require_role
from ..models import FailedWorkRequestsRow, ParkedSignalsForPlannerRow
from ..store import View
from ._common import LIST_ERRORS, Store, filters, uuid_query

FAILED_WORK_REQUESTS = View("FailedWorkRequestsRow", "WorkRequestId")
PARKED_SIGNALS = View("ParkedSignalsForPlannerRow", "SignalId")

router = APIRouter(tags=["Maintenance"], dependencies=[Depends(require_role(MAINTENANCE_PLANNER))])


@router.get("/maintenance/failed-work-requests", operation_id="FailedWorkRequests",
            response_model=list[FailedWorkRequestsRow], responses=LIST_ERRORS,
            summary="List the FailedWorkRequests rows.")
def failed_work_requests(store: Store, work_request_id: str | None = uuid_query("workRequestId")):
    rows = store.list(FAILED_WORK_REQUESTS, filters(WorkRequestId=("workRequestId", work_request_id)))
    return [FailedWorkRequestsRow.model_validate(r) for r in rows]


@router.get("/maintenance/parked-signals-for-planner", operation_id="ParkedSignalsForPlanner",
            response_model=list[ParkedSignalsForPlannerRow], responses=LIST_ERRORS,
            summary="List the ParkedSignalsForPlanner rows.")
def parked_signals(store: Store, signal_id: str | None = uuid_query("signalId")):
    rows = store.list(PARKED_SIGNALS, filters(SignalId=("signalId", signal_id)))
    return [ParkedSignalsForPlannerRow.model_validate(r) for r in rows]
