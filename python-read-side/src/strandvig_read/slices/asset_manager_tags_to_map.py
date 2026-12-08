"""Query slice AssetManagerTagsToMap (context SignalMapping): an asset manager sees the tags that wait for an asset
(screen S3 for the asset manager; card emf-zh56e.15). View TagsWithoutAssetForAssetManager. Role: asset-manager.
C#: app/src/SignalMapping/AssetManagerTagsToMap/AssetManagerTagsToMap.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import ASSET_MANAGER, require_role
from ..models import TagsWithoutAssetForAssetManagerRow
from ..store import View
from ._common import LIST_ERRORS, Store, filters, uuid_query

TAGS_WITHOUT_ASSET = View("TagsWithoutAssetForAssetManagerRow", "TagId")

router = APIRouter(tags=["SignalMapping"], dependencies=[Depends(require_role(ASSET_MANAGER))])


@router.get("/signal-mapping/tags-without-asset-for-asset-manager", operation_id="TagsWithoutAssetForAssetManager",
            response_model=list[TagsWithoutAssetForAssetManagerRow], responses=LIST_ERRORS,
            summary="List the TagsWithoutAssetForAssetManager rows.")
def tags_without_asset(store: Store, tag_id: str | None = uuid_query("tagId")):
    rows = store.list(TAGS_WITHOUT_ASSET, filters(TagId=("tagId", tag_id)))
    return [TagsWithoutAssetForAssetManagerRow.model_validate(r) for r in rows]
