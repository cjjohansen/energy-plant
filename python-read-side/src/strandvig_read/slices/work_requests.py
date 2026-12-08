"""Query slice WorkRequests (context Maintenance): a planner sees each work request, how often its problem happened,
how often it was sent and its work order (screen S8). Views WorkRequestRows and WorkRequestDetail.
Role: maintenance-planner. C#: app/src/Maintenance/WorkRequests/WorkRequests.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import MAINTENANCE_PLANNER, require_role
from ..filters import uuid_path
from ..models import WorkRequestDetailRow, WorkRequestRowsRow
from ..store import View
from ._common import DETAIL_ERRORS, LIST_ERRORS, Store, filters, not_found, uuid_query

WORK_REQUEST_ROWS = View("WorkRequestRowsRow", "WorkRequestId")
WORK_REQUEST_DETAIL = View("WorkRequestDetailRow", "WorkRequestId")

router = APIRouter(tags=["Maintenance"], dependencies=[Depends(require_role(MAINTENANCE_PLANNER))])


@router.get("/maintenance/work-request-rows", operation_id="WorkRequestRows", response_model=list[WorkRequestRowsRow],
            responses=LIST_ERRORS, summary="List the WorkRequestRows rows.")
def work_request_rows(store: Store, work_request_id: str | None = uuid_query("workRequestId")):
    rows = store.list(WORK_REQUEST_ROWS, filters(WorkRequestId=("workRequestId", work_request_id)))
    return [WorkRequestRowsRow.model_validate(r) for r in rows]


@router.get("/maintenance/work-request-detail/{workRequestId}", operation_id="WorkRequestDetail",
            response_model=WorkRequestDetailRow, responses=DETAIL_ERRORS,
            summary="Get one WorkRequestDetail row by workRequestId.")
def work_request_detail(workRequestId: str, store: Store):
    row_id = uuid_path(workRequestId)
    row = store.load(WORK_REQUEST_DETAIL, row_id) if row_id else None
    return WorkRequestDetailRow.model_validate(row) if row else not_found()
