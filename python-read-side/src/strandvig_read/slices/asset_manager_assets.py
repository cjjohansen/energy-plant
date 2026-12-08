"""Query slice AssetManagerAssets (context SignalMapping): an asset manager sees the assets the ERP published and whether each is in service
(screen S6 for an asset manager; card emf-zh56e.15). Views AssetsForAssetManager and AssetDetailForAssetManager. Role: asset-manager.
C#: app/src/SignalMapping/AssetManagerAssets/AssetManagerAssets.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import ASSET_MANAGER, require_role
from ..filters import uuid_path
from ..models import AssetDetailForAssetManagerRow, AssetsForAssetManagerRow
from ..store import View
from ._common import DETAIL_ERRORS, LIST_ERRORS, Store, filters, not_found, uuid_query

ASSETS = View("AssetsForAssetManagerRow", "AssetId")
ASSET_DETAIL = View("AssetDetailForAssetManagerRow", "AssetId")

router = APIRouter(tags=["SignalMapping"], dependencies=[Depends(require_role(ASSET_MANAGER))])


@router.get("/signal-mapping/assets-for-asset-manager", operation_id="AssetsForAssetManager", response_model=list[AssetsForAssetManagerRow], responses=LIST_ERRORS,
            summary="List the AssetsForAssetManager rows.")
def assets(store: Store, asset_id: str | None = uuid_query("assetId")):
    rows = store.list(ASSETS, filters(AssetId=("assetId", asset_id)))
    return [AssetsForAssetManagerRow.model_validate(r) for r in rows]


@router.get("/signal-mapping/asset-detail-for-asset-manager/{assetId}", operation_id="AssetDetailForAssetManager", response_model=AssetDetailForAssetManagerRow,
            responses=DETAIL_ERRORS, summary="Get one AssetDetailForAssetManager row by assetId.")
def asset_detail(assetId: str, store: Store):
    row_id = uuid_path(assetId)
    row = store.load(ASSET_DETAIL, row_id) if row_id else None
    return AssetDetailForAssetManagerRow.model_validate(row) if row else not_found()
