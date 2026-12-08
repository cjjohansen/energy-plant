"""Query slice EngineerNeedsAttention (context Maintenance): a control engineer sees the work requests the ERP
declined or did not answer, read only; only the planner retries and withdraws them (screen S9 for the control
engineer; card emf-zh56e.19, question 4). View FailedWorkRequestsForEngineer. Role: ot-engineer.
C#: app/src/Maintenance/EngineerNeedsAttention/EngineerNeedsAttention.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import OT_ENGINEER, require_role
from ..models import FailedWorkRequestsForEngineerRow
from ..store import View
from ._common import LIST_ERRORS, Store, filters, uuid_query

FAILED_WORK_REQUESTS = View("FailedWorkRequestsForEngineerRow", "WorkRequestId")

router = APIRouter(tags=["Maintenance"], dependencies=[Depends(require_role(OT_ENGINEER))])


@router.get("/maintenance/failed-work-requests-for-engineer", operation_id="FailedWorkRequestsForEngineer",
            response_model=list[FailedWorkRequestsForEngineerRow], responses=LIST_ERRORS,
            summary="List the FailedWorkRequestsForEngineer rows.")
def failed_work_requests(store: Store, work_request_id: str | None = uuid_query("workRequestId")):
    rows = store.list(FAILED_WORK_REQUESTS, filters(WorkRequestId=("workRequestId", work_request_id)))
    return [FailedWorkRequestsForEngineerRow.model_validate(r) for r in rows]
