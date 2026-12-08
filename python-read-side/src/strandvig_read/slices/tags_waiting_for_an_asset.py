"""Query slice TagsWaitingForAnAsset (context SignalMapping): the tags that have no asset yet, or lost it.
View TagsWithoutAsset. Role: ot-engineer.
C#: app/src/SignalMapping/TagsWaitingForAnAsset/TagsWaitingForAnAsset.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import OT_ENGINEER, require_role
from ..models import TagsWithoutAssetRow
from ..store import View
from ._common import LIST_ERRORS, Store, filters, uuid_query

TAGS_WITHOUT_ASSET = View("TagsWithoutAssetRow", "TagId")

router = APIRouter(tags=["SignalMapping"], dependencies=[Depends(require_role(OT_ENGINEER))])


@router.get("/signal-mapping/tags-without-asset", operation_id="TagsWithoutAsset",
            response_model=list[TagsWithoutAssetRow], responses=LIST_ERRORS, summary="List the TagsWithoutAsset rows.")
def tags_without_asset(store: Store, tag_id: str | None = uuid_query("tagId")):
    rows = store.list(TAGS_WITHOUT_ASSET, filters(TagId=("tagId", tag_id)))
    return [TagsWithoutAssetRow.model_validate(r) for r in rows]
