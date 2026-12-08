"""Query slice AssetMappingChanges (context SignalMapping): a planner sees the tag mapping changes of an asset, for
the asset timeline (screen AssetMappingChangeList). View MappingChangesOfAssets. Role: maintenance-planner.
C#: app/src/SignalMapping/AssetMappingChanges/AssetMappingChanges.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import MAINTENANCE_PLANNER, require_role
from ..models import MappingChangesOfAssetsRow
from ..store import View
from ._common import LIST_ERRORS, Store, filters, uuid_query

MAPPING_CHANGES_OF_ASSETS = View("MappingChangesOfAssetsRow", "ChangeId")

router = APIRouter(tags=["SignalMapping"], dependencies=[Depends(require_role(MAINTENANCE_PLANNER))])


@router.get("/signal-mapping/mapping-changes-of-assets", operation_id="MappingChangesOfAssets",
            response_model=list[MappingChangesOfAssetsRow], responses=LIST_ERRORS,
            summary="List the MappingChangesOfAssets rows.")
def mapping_changes_of_assets(store: Store, change_id: str | None = uuid_query("changeId"),
                              asset_id: str | None = uuid_query("assetId"), tag_id: str | None = uuid_query("tagId")):
    rows = store.list(MAPPING_CHANGES_OF_ASSETS, filters(ChangeId=("changeId", change_id), AssetId=("assetId", asset_id),
                                                          TagId=("tagId", tag_id)))
    return [MappingChangesOfAssetsRow.model_validate(r) for r in rows]
