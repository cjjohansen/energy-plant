"""Query slice ParkedSignalList (context Maintenance): a control engineer sees the signals parked because their tag
has no asset (screen S9). View ParkedSignals. Role: ot-engineer.
C#: app/src/Maintenance/ParkedSignalList/ParkedSignalList.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import OT_ENGINEER, require_role
from ..models import ParkedSignalsRow
from ..store import View
from ._common import LIST_ERRORS, Store, filters, uuid_query

PARKED_SIGNALS = View("ParkedSignalsRow", "SignalId")

router = APIRouter(tags=["Maintenance"], dependencies=[Depends(require_role(OT_ENGINEER))])


@router.get("/maintenance/parked-signals", operation_id="ParkedSignals", response_model=list[ParkedSignalsRow],
            responses=LIST_ERRORS, summary="List the ParkedSignals rows.")
def parked_signals(store: Store, signal_id: str | None = uuid_query("signalId")):
    rows = store.list(PARKED_SIGNALS, filters(SignalId=("signalId", signal_id)))
    return [ParkedSignalsRow.model_validate(r) for r in rows]
