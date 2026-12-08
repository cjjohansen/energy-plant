"""Query slice AssetTimeline (context Maintenance): a planner sees the work requests of an asset with the time of each
step, and the signals that opened or joined them (screen AssetTimelineList). Views AssetWorkRequestSteps and
AssetSignals. Role: maintenance-planner. C#: app/src/Maintenance/AssetTimeline/AssetTimeline.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import MAINTENANCE_PLANNER, require_role
from ..models import AssetSignalsRow, AssetWorkRequestStepsRow
from ..store import View
from ._common import LIST_ERRORS, Store, filters, uuid_query

ASSET_WORK_REQUEST_STEPS = View("AssetWorkRequestStepsRow", "WorkRequestId")
ASSET_SIGNALS = View("AssetSignalsRow", "SignalId")

router = APIRouter(tags=["Maintenance"], dependencies=[Depends(require_role(MAINTENANCE_PLANNER))])


@router.get("/maintenance/asset-work-request-steps", operation_id="AssetWorkRequestSteps",
            response_model=list[AssetWorkRequestStepsRow], responses=LIST_ERRORS,
            summary="List the AssetWorkRequestSteps rows.")
def asset_work_request_steps(store: Store, work_request_id: str | None = uuid_query("workRequestId"),
                             asset_id: str | None = uuid_query("assetId")):
    rows = store.list(ASSET_WORK_REQUEST_STEPS, filters(WorkRequestId=("workRequestId", work_request_id),
                                                        AssetId=("assetId", asset_id)))
    return [AssetWorkRequestStepsRow.model_validate(r) for r in rows]


@router.get("/maintenance/asset-signals", operation_id="AssetSignals", response_model=list[AssetSignalsRow],
            responses=LIST_ERRORS, summary="List the AssetSignals rows.")
def asset_signals(store: Store, signal_id: str | None = uuid_query("signalId"), asset_id: str | None = uuid_query("assetId"),
                  work_request_id: str | None = uuid_query("workRequestId")):
    rows = store.list(ASSET_SIGNALS, filters(SignalId=("signalId", signal_id), AssetId=("assetId", asset_id),
                                             WorkRequestId=("workRequestId", work_request_id)))
    return [AssetSignalsRow.model_validate(r) for r in rows]
