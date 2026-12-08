"""Query slice EngineerAssetTimeline (context Maintenance): the control engineer sees the work requests of an asset with
the time of each step, and the signals that opened or joined them, the same rows as AssetTimeline. Views
AssetWorkRequestStepsForEngineer and AssetSignalsForEngineer. Role: ot-engineer.
C#: app/src/Maintenance/EngineerAssetTimeline/EngineerAssetTimeline.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import OT_ENGINEER, require_role
from ..models import AssetSignalsForEngineerRow, AssetWorkRequestStepsForEngineerRow
from ..store import View
from ._common import LIST_ERRORS, Store, filters, uuid_query

ASSET_WORK_REQUEST_STEPS_FOR_ENGINEER = View("AssetWorkRequestStepsForEngineerRow", "WorkRequestId")
ASSET_SIGNALS_FOR_ENGINEER = View("AssetSignalsForEngineerRow", "SignalId")

router = APIRouter(tags=["Maintenance"], dependencies=[Depends(require_role(OT_ENGINEER))])


@router.get("/maintenance/asset-work-request-steps-for-engineer", operation_id="AssetWorkRequestStepsForEngineer",
            response_model=list[AssetWorkRequestStepsForEngineerRow], responses=LIST_ERRORS,
            summary="List the AssetWorkRequestStepsForEngineer rows.")
def asset_work_request_steps_for_engineer(store: Store, work_request_id: str | None = uuid_query("workRequestId"),
                                          asset_id: str | None = uuid_query("assetId")):
    rows = store.list(ASSET_WORK_REQUEST_STEPS_FOR_ENGINEER, filters(WorkRequestId=("workRequestId", work_request_id),
                                                                     AssetId=("assetId", asset_id)))
    return [AssetWorkRequestStepsForEngineerRow.model_validate(r) for r in rows]


@router.get("/maintenance/asset-signals-for-engineer", operation_id="AssetSignalsForEngineer",
            response_model=list[AssetSignalsForEngineerRow], responses=LIST_ERRORS,
            summary="List the AssetSignalsForEngineer rows.")
def asset_signals_for_engineer(store: Store, signal_id: str | None = uuid_query("signalId"),
                               asset_id: str | None = uuid_query("assetId"),
                               work_request_id: str | None = uuid_query("workRequestId")):
    rows = store.list(ASSET_SIGNALS_FOR_ENGINEER, filters(SignalId=("signalId", signal_id), AssetId=("assetId", asset_id),
                                                          WorkRequestId=("workRequestId", work_request_id)))
    return [AssetSignalsForEngineerRow.model_validate(r) for r in rows]
