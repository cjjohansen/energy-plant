"""Query slice PlantOverview (context SignalMapping): a planner sees the plants on a map and the asset tree of the
functional locations (screen PlantMap). Views Plants, PlantDetail and AssetTree. Role: maintenance-planner.
C#: app/src/SignalMapping/PlantOverview/PlantOverview.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import MAINTENANCE_PLANNER, require_role
from ..filters import uuid_path
from ..models import AssetTreeRow, PlantDetailRow, PlantsRow
from ..store import View
from ._common import DETAIL_ERRORS, LIST_ERRORS, Store, filters, not_found, uuid_query

PLANTS = View("PlantsRow", "PlantId")
PLANT_DETAIL = View("PlantDetailRow", "PlantId")
ASSET_TREE = View("AssetTreeRow", "AssetId")

router = APIRouter(tags=["SignalMapping"], dependencies=[Depends(require_role(MAINTENANCE_PLANNER))])


@router.get("/signal-mapping/plants", operation_id="Plants", response_model=list[PlantsRow], responses=LIST_ERRORS,
            summary="List the Plants rows.")
def plants(store: Store, plant_id: str | None = uuid_query("plantId")):
    rows = store.list(PLANTS, filters(PlantId=("plantId", plant_id)))
    return [PlantsRow.model_validate(r) for r in rows]


@router.get("/signal-mapping/plant-detail/{plantId}", operation_id="PlantDetail", response_model=PlantDetailRow,
            responses=DETAIL_ERRORS, summary="Get one PlantDetail row by plantId.")
def plant_detail(plantId: str, store: Store):
    row_id = uuid_path(plantId)
    row = store.load(PLANT_DETAIL, row_id) if row_id else None
    return PlantDetailRow.model_validate(row) if row else not_found()


@router.get("/signal-mapping/asset-tree", operation_id="AssetTree", response_model=list[AssetTreeRow],
            responses=LIST_ERRORS, summary="List the AssetTree rows.")
def asset_tree(store: Store, asset_id: str | None = uuid_query("assetId")):
    rows = store.list(ASSET_TREE, filters(AssetId=("assetId", asset_id)))
    return [AssetTreeRow.model_validate(r) for r in rows]
