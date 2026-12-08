"""Query slice OtTags (context SignalMapping): a control engineer sees every OT tag and the asset it is mapped to
(screens S1 and S2). Views Tags, MappedAssetStatus and TagDetail. Role: ot-engineer.
C#: app/src/SignalMapping/OtTags/OtTags.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import OT_ENGINEER, require_role
from ..filters import uuid_path
from ..models import MappedAssetStatusRow, TagDetailRow, TagsRow
from ..store import View
from ._common import DETAIL_ERRORS, LIST_ERRORS, Store, filters, not_found, uuid_query

TAGS = View("TagsRow", "TagId")
MAPPED_ASSET_STATUS = View("MappedAssetStatusRow", "AssetId")
TAG_DETAIL = View("TagDetailRow", "TagId")

router = APIRouter(tags=["SignalMapping"], dependencies=[Depends(require_role(OT_ENGINEER))])


@router.get("/signal-mapping/tags", operation_id="Tags", response_model=list[TagsRow], responses=LIST_ERRORS,
            summary="List the Tags rows.")
def tags(store: Store, tag_id: str | None = uuid_query("tagId"), asset_id: str | None = uuid_query("assetId")):
    rows = store.list(TAGS, filters(TagId=("tagId", tag_id), AssetId=("assetId", asset_id)))
    return [TagsRow.model_validate(r) for r in rows]


@router.get("/signal-mapping/mapped-asset-status", operation_id="MappedAssetStatus",
            response_model=list[MappedAssetStatusRow], responses=LIST_ERRORS, summary="List the MappedAssetStatus rows.")
def mapped_asset_status(store: Store, asset_id: str | None = uuid_query("assetId")):
    rows = store.list(MAPPED_ASSET_STATUS, filters(AssetId=("assetId", asset_id)))
    return [MappedAssetStatusRow.model_validate(r) for r in rows]


@router.get("/signal-mapping/tag-detail/{tagId}", operation_id="TagDetail", response_model=TagDetailRow,
            responses=DETAIL_ERRORS, summary="Get one TagDetail row by tagId.")
def tag_detail(tagId: str, store: Store):
    row_id = uuid_path(tagId)
    row = store.load(TAG_DETAIL, row_id) if row_id else None
    return TagDetailRow.model_validate(row) if row else not_found()
