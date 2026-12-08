"""Query slice AssetManagerAssetTree (context SignalMapping): the asset manager sees the asset tree by functional
location, the same rows as AssetTree. View AssetTreeForAssetManager. Role: asset-manager.
C#: app/src/SignalMapping/AssetManagerAssetTree/AssetManagerAssetTree.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import ASSET_MANAGER, require_role
from ..models import AssetTreeForAssetManagerRow
from ..store import View
from ._common import LIST_ERRORS, Store, filters, uuid_query

ASSET_TREE_FOR_ASSET_MANAGER = View("AssetTreeForAssetManagerRow", "AssetId")

router = APIRouter(tags=["SignalMapping"], dependencies=[Depends(require_role(ASSET_MANAGER))])


@router.get("/signal-mapping/asset-tree-for-asset-manager", operation_id="AssetTreeForAssetManager",
            response_model=list[AssetTreeForAssetManagerRow], responses=LIST_ERRORS,
            summary="List the AssetTreeForAssetManager rows.")
def asset_tree_for_asset_manager(store: Store, asset_id: str | None = uuid_query("assetId")):
    rows = store.list(ASSET_TREE_FOR_ASSET_MANAGER, filters(AssetId=("assetId", asset_id)))
    return [AssetTreeForAssetManagerRow.model_validate(r) for r in rows]
