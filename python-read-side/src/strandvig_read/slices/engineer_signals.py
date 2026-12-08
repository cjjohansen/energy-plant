"""Query slice EngineerSignals (context Maintenance): a control engineer sees every alarm and finding taken in and
what became of it (screen S7 for the control engineer; card emf-zh56e.15). Views SignalsForEngineer and
SignalDetailForEngineer. Role: ot-engineer.
C#: app/src/Maintenance/EngineerSignals/EngineerSignals.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import OT_ENGINEER, require_role
from ..filters import uuid_path
from ..models import SignalDetailForEngineerRow, SignalsForEngineerRow
from ..store import View
from ._common import DETAIL_ERRORS, LIST_ERRORS, Store, filters, not_found, uuid_query

SIGNALS = View("SignalsForEngineerRow", "SignalId")
SIGNAL_DETAIL = View("SignalDetailForEngineerRow", "SignalId")

router = APIRouter(tags=["Maintenance"], dependencies=[Depends(require_role(OT_ENGINEER))])


@router.get("/maintenance/signals-for-engineer", operation_id="SignalsForEngineer",
            response_model=list[SignalsForEngineerRow], responses=LIST_ERRORS,
            summary="List the SignalsForEngineer rows.")
def signals(store: Store, signal_id: str | None = uuid_query("signalId")):
    rows = store.list(SIGNALS, filters(SignalId=("signalId", signal_id)))
    return [SignalsForEngineerRow.model_validate(r) for r in rows]


@router.get("/maintenance/signal-detail-for-engineer/{signalId}", operation_id="SignalDetailForEngineer",
            response_model=SignalDetailForEngineerRow, responses=DETAIL_ERRORS,
            summary="Get one SignalDetailForEngineer row by signalId.")
def signal_detail(signalId: str, store: Store):
    row_id = uuid_path(signalId)
    row = store.load(SIGNAL_DETAIL, row_id) if row_id else None
    return SignalDetailForEngineerRow.model_validate(row) if row else not_found()
