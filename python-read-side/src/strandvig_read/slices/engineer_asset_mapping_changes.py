"""Query slice EngineerAssetMappingChanges (context SignalMapping): the control engineer sees the tag mapping changes
of an asset, the same rows as MappingChangesOfAssets. View MappingChangesOfAssetsForEngineer. Role: ot-engineer.
C#: app/src/SignalMapping/EngineerAssetMappingChanges/EngineerAssetMappingChanges.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import OT_ENGINEER, require_role
from ..models import MappingChangesOfAssetsForEngineerRow
from ..store import View
from ._common import LIST_ERRORS, Store, filters, uuid_query

MAPPING_CHANGES_OF_ASSETS_FOR_ENGINEER = View("MappingChangesOfAssetsForEngineerRow", "ChangeId")

router = APIRouter(tags=["SignalMapping"], dependencies=[Depends(require_role(OT_ENGINEER))])


@router.get("/signal-mapping/mapping-changes-of-assets-for-engineer", operation_id="MappingChangesOfAssetsForEngineer",
            response_model=list[MappingChangesOfAssetsForEngineerRow], responses=LIST_ERRORS,
            summary="List the MappingChangesOfAssetsForEngineer rows.")
def mapping_changes_of_assets_for_engineer(store: Store, change_id: str | None = uuid_query("changeId"),
                                           asset_id: str | None = uuid_query("assetId"),
                                           tag_id: str | None = uuid_query("tagId")):
    rows = store.list(MAPPING_CHANGES_OF_ASSETS_FOR_ENGINEER, filters(ChangeId=("changeId", change_id),
                                                                       AssetId=("assetId", asset_id),
                                                                       TagId=("tagId", tag_id)))
    return [MappingChangesOfAssetsForEngineerRow.model_validate(r) for r in rows]
