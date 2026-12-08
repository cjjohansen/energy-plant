"""Query slice AssetManagerAssetTimeline (context Maintenance): the asset manager sees the work requests of an asset
with the time of each step, and the signals that opened or joined them, the same rows as AssetTimeline. Views
AssetWorkRequestStepsForAssetManager and AssetSignalsForAssetManager. Role: asset-manager.
C#: app/src/Maintenance/AssetManagerAssetTimeline/AssetManagerAssetTimeline.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import ASSET_MANAGER, require_role
from ..models import AssetSignalsForAssetManagerRow, AssetWorkRequestStepsForAssetManagerRow
from ..store import View
from ._common import LIST_ERRORS, Store, filters, uuid_query

ASSET_WORK_REQUEST_STEPS_FOR_ASSET_MANAGER = View("AssetWorkRequestStepsForAssetManagerRow", "WorkRequestId")
ASSET_SIGNALS_FOR_ASSET_MANAGER = View("AssetSignalsForAssetManagerRow", "SignalId")

router = APIRouter(tags=["Maintenance"], dependencies=[Depends(require_role(ASSET_MANAGER))])


@router.get("/maintenance/asset-work-request-steps-for-asset-manager", operation_id="AssetWorkRequestStepsForAssetManager",
            response_model=list[AssetWorkRequestStepsForAssetManagerRow], responses=LIST_ERRORS,
            summary="List the AssetWorkRequestStepsForAssetManager rows.")
def asset_work_request_steps_for_asset_manager(store: Store, work_request_id: str | None = uuid_query("workRequestId"),
                                               asset_id: str | None = uuid_query("assetId")):
    rows = store.list(ASSET_WORK_REQUEST_STEPS_FOR_ASSET_MANAGER,
                      filters(WorkRequestId=("workRequestId", work_request_id), AssetId=("assetId", asset_id)))
    return [AssetWorkRequestStepsForAssetManagerRow.model_validate(r) for r in rows]


@router.get("/maintenance/asset-signals-for-asset-manager", operation_id="AssetSignalsForAssetManager",
            response_model=list[AssetSignalsForAssetManagerRow], responses=LIST_ERRORS,
            summary="List the AssetSignalsForAssetManager rows.")
def asset_signals_for_asset_manager(store: Store, signal_id: str | None = uuid_query("signalId"),
                                    asset_id: str | None = uuid_query("assetId"),
                                    work_request_id: str | None = uuid_query("workRequestId")):
    rows = store.list(ASSET_SIGNALS_FOR_ASSET_MANAGER, filters(SignalId=("signalId", signal_id),
                                                               AssetId=("assetId", asset_id),
                                                               WorkRequestId=("workRequestId", work_request_id)))
    return [AssetSignalsForAssetManagerRow.model_validate(r) for r in rows]
