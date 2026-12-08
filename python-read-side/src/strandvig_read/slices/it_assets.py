"""Query slice ItAssets (context SignalMapping): a control engineer sees the assets the ERP published, to pick one
for a tag (screen S6). Views Assets and AssetDetail. Role: ot-engineer.
C#: app/src/SignalMapping/ItAssets/ItAssets.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import OT_ENGINEER, require_role
from ..filters import uuid_path
from ..models import AssetDetailRow, AssetsRow
from ..store import View
from ._common import DETAIL_ERRORS, LIST_ERRORS, Store, filters, not_found, uuid_query

ASSETS = View("AssetsRow", "AssetId")
ASSET_DETAIL = View("AssetDetailRow", "AssetId")

router = APIRouter(tags=["SignalMapping"], dependencies=[Depends(require_role(OT_ENGINEER))])


@router.get("/signal-mapping/assets", operation_id="Assets", response_model=list[AssetsRow], responses=LIST_ERRORS,
            summary="List the Assets rows.")
def assets(store: Store, asset_id: str | None = uuid_query("assetId")):
    rows = store.list(ASSETS, filters(AssetId=("assetId", asset_id)))
    return [AssetsRow.model_validate(r) for r in rows]


@router.get("/signal-mapping/asset-detail/{assetId}", operation_id="AssetDetail", response_model=AssetDetailRow,
            responses=DETAIL_ERRORS, summary="Get one AssetDetail row by assetId.")
def asset_detail(assetId: str, store: Store):
    row_id = uuid_path(assetId)
    row = store.load(ASSET_DETAIL, row_id) if row_id else None
    return AssetDetailRow.model_validate(row) if row else not_found()
