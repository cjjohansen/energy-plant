"""Query slice EngineerAssetAlarms (context Maintenance): the control engineer sees the asset alarm map, the same rows
as AssetAlarmStatus. View AssetAlarmStatusForEngineer. Role: ot-engineer.
C#: app/src/Maintenance/EngineerAssetAlarms/EngineerAssetAlarms.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import OT_ENGINEER, require_role
from ..models import AssetAlarmStatusForEngineerRow
from ..store import View
from ._common import LIST_ERRORS, Store, filters, uuid_query

ASSET_ALARM_STATUS_FOR_ENGINEER = View("AssetAlarmStatusForEngineerRow", "AssetId")

router = APIRouter(tags=["Maintenance"], dependencies=[Depends(require_role(OT_ENGINEER))])


@router.get("/maintenance/asset-alarm-status-for-engineer", operation_id="AssetAlarmStatusForEngineer",
            response_model=list[AssetAlarmStatusForEngineerRow], responses=LIST_ERRORS,
            summary="List the AssetAlarmStatusForEngineer rows.")
def asset_alarm_status_for_engineer(store: Store, asset_id: str | None = uuid_query("assetId")):
    rows = store.list(ASSET_ALARM_STATUS_FOR_ENGINEER, filters(AssetId=("assetId", asset_id)))
    return [AssetAlarmStatusForEngineerRow.model_validate(r) for r in rows]
