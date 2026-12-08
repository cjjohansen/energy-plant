"""Query slice AssetAlarms (context Maintenance): a planner sees each asset with a mapped tag as a pin on the map,
coloured by its alarm status (screen AssetAlarmMap). View AssetAlarmStatus. Role: maintenance-planner.
C#: app/src/Maintenance/AssetAlarms/AssetAlarms.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import MAINTENANCE_PLANNER, require_role
from ..models import AssetAlarmStatusRow
from ..store import View
from ._common import LIST_ERRORS, Store, filters, uuid_query

ASSET_ALARM_STATUS = View("AssetAlarmStatusRow", "AssetId")

router = APIRouter(tags=["Maintenance"], dependencies=[Depends(require_role(MAINTENANCE_PLANNER))])


@router.get("/maintenance/asset-alarm-status", operation_id="AssetAlarmStatus", response_model=list[AssetAlarmStatusRow],
            responses=LIST_ERRORS, summary="List the AssetAlarmStatus rows.")
def asset_alarm_status(store: Store, asset_id: str | None = uuid_query("assetId")):
    rows = store.list(ASSET_ALARM_STATUS, filters(AssetId=("assetId", asset_id)))
    return [AssetAlarmStatusRow.model_validate(r) for r in rows]
