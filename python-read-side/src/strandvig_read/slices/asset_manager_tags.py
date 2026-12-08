"""Query slice AssetManagerTags (context SignalMapping): an asset manager sees every OT tag, the asset it is mapped
to, and every change of a mapping: who, when, why (screens S1 and S2 for the asset manager; cards emf-zh56e.15 and
emf-zh56e.19). Views TagsForAssetManager, MappedAssetStatusForAssetManager, TagDetailForAssetManager and
TagMappingChanges. Role: asset-manager.
C#: app/src/SignalMapping/AssetManagerTags/AssetManagerTags.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import ASSET_MANAGER, require_role
from ..filters import uuid_path
from ..models import (
    MappedAssetStatusForAssetManagerRow,
    TagDetailForAssetManagerRow,
    TagMappingChangesRow,
    TagsForAssetManagerRow,
)
from ..store import View
from ._common import DETAIL_ERRORS, LIST_ERRORS, Store, filters, not_found, uuid_query

TAGS = View("TagsForAssetManagerRow", "TagId")
MAPPED_ASSET_STATUS = View("MappedAssetStatusForAssetManagerRow", "AssetId")
TAG_DETAIL = View("TagDetailForAssetManagerRow", "TagId")
TAG_MAPPING_CHANGES = View("TagMappingChangesRow", "ChangeId")

router = APIRouter(tags=["SignalMapping"], dependencies=[Depends(require_role(ASSET_MANAGER))])


@router.get("/signal-mapping/tags-for-asset-manager", operation_id="TagsForAssetManager",
            response_model=list[TagsForAssetManagerRow], responses=LIST_ERRORS,
            summary="List the TagsForAssetManager rows.")
def tags(store: Store, tag_id: str | None = uuid_query("tagId"), asset_id: str | None = uuid_query("assetId")):
    rows = store.list(TAGS, filters(TagId=("tagId", tag_id), AssetId=("assetId", asset_id)))
    return [TagsForAssetManagerRow.model_validate(r) for r in rows]


@router.get("/signal-mapping/mapped-asset-status-for-asset-manager", operation_id="MappedAssetStatusForAssetManager",
            response_model=list[MappedAssetStatusForAssetManagerRow], responses=LIST_ERRORS,
            summary="List the MappedAssetStatusForAssetManager rows.")
def mapped_asset_status(store: Store, asset_id: str | None = uuid_query("assetId")):
    rows = store.list(MAPPED_ASSET_STATUS, filters(AssetId=("assetId", asset_id)))
    return [MappedAssetStatusForAssetManagerRow.model_validate(r) for r in rows]


@router.get("/signal-mapping/tag-detail-for-asset-manager/{tagId}", operation_id="TagDetailForAssetManager",
            response_model=TagDetailForAssetManagerRow, responses=DETAIL_ERRORS,
            summary="Get one TagDetailForAssetManager row by tagId.")
def tag_detail(tagId: str, store: Store):
    row_id = uuid_path(tagId)
    row = store.load(TAG_DETAIL, row_id) if row_id else None
    return TagDetailForAssetManagerRow.model_validate(row) if row else not_found()


@router.get("/signal-mapping/tag-mapping-changes", operation_id="TagMappingChanges",
            response_model=list[TagMappingChangesRow], responses=LIST_ERRORS,
            summary="List the TagMappingChanges rows.")
def tag_mapping_changes(store: Store, change_id: str | None = uuid_query("changeId"),
                        tag_id: str | None = uuid_query("tagId")):
    rows = store.list(TAG_MAPPING_CHANGES, filters(ChangeId=("changeId", change_id), TagId=("tagId", tag_id)))
    return [TagMappingChangesRow.model_validate(r) for r in rows]
