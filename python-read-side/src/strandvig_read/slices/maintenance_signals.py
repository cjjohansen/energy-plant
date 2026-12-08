"""Query slice MaintenanceSignals (context Maintenance): a planner sees every alarm and finding taken in and what
became of it (screen S7). Views Signals and SignalDetail. Role: maintenance-planner.
C#: app/src/Maintenance/MaintenanceSignals/MaintenanceSignals.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import MAINTENANCE_PLANNER, require_role
from ..filters import uuid_path
from ..models import SignalDetailRow, SignalsRow
from ..store import View
from ._common import DETAIL_ERRORS, LIST_ERRORS, Store, filters, not_found, uuid_query

SIGNALS = View("SignalsRow", "SignalId")
SIGNAL_DETAIL = View("SignalDetailRow", "SignalId")

router = APIRouter(tags=["Maintenance"], dependencies=[Depends(require_role(MAINTENANCE_PLANNER))])


@router.get("/maintenance/signals", operation_id="Signals", response_model=list[SignalsRow], responses=LIST_ERRORS,
            summary="List the Signals rows.")
def signals(store: Store, signal_id: str | None = uuid_query("signalId")):
    rows = store.list(SIGNALS, filters(SignalId=("signalId", signal_id)))
    return [SignalsRow.model_validate(r) for r in rows]


@router.get("/maintenance/signal-detail/{signalId}", operation_id="SignalDetail", response_model=SignalDetailRow,
            responses=DETAIL_ERRORS, summary="Get one SignalDetail row by signalId.")
def signal_detail(signalId: str, store: Store):
    row_id = uuid_path(signalId)
    row = store.load(SIGNAL_DETAIL, row_id) if row_id else None
    return SignalDetailRow.model_validate(row) if row else not_found()
