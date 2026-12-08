"""Query slice PlannerAssets (context SignalMapping): a planner sees the assets the ERP published and whether each is in service
(screen S6 for a planner; card emf-zh56e.15). Views AssetsForPlanner and AssetDetailForPlanner. Role: maintenance-planner.
C#: app/src/SignalMapping/PlannerAssets/PlannerAssets.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import MAINTENANCE_PLANNER, require_role
from ..filters import uuid_path
from ..models import AssetDetailForPlannerRow, AssetsForPlannerRow
from ..store import View
from ._common import DETAIL_ERRORS, LIST_ERRORS, Store, filters, not_found, uuid_query

ASSETS = View("AssetsForPlannerRow", "AssetId")
ASSET_DETAIL = View("AssetDetailForPlannerRow", "AssetId")

router = APIRouter(tags=["SignalMapping"], dependencies=[Depends(require_role(MAINTENANCE_PLANNER))])


@router.get("/signal-mapping/assets-for-planner", operation_id="AssetsForPlanner", response_model=list[AssetsForPlannerRow], responses=LIST_ERRORS,
            summary="List the AssetsForPlanner rows.")
def assets(store: Store, asset_id: str | None = uuid_query("assetId")):
    rows = store.list(ASSETS, filters(AssetId=("assetId", asset_id)))
    return [AssetsForPlannerRow.model_validate(r) for r in rows]


@router.get("/signal-mapping/asset-detail-for-planner/{assetId}", operation_id="AssetDetailForPlanner", response_model=AssetDetailForPlannerRow,
            responses=DETAIL_ERRORS, summary="Get one AssetDetailForPlanner row by assetId.")
def asset_detail(assetId: str, store: Store):
    row_id = uuid_path(assetId)
    row = store.load(ASSET_DETAIL, row_id) if row_id else None
    return AssetDetailForPlannerRow.model_validate(row) if row else not_found()
