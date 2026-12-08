"""Query slice EngineerPlantOverview (context SignalMapping): the control engineer sees the plants on a map, the same
rows as Plants. View PlantsForEngineer. Role: ot-engineer.
C#: app/src/SignalMapping/EngineerPlantOverview/EngineerPlantOverview.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import OT_ENGINEER, require_role
from ..models import PlantsForEngineerRow
from ..store import View
from ._common import LIST_ERRORS, Store, filters, uuid_query

PLANTS_FOR_ENGINEER = View("PlantsForEngineerRow", "PlantId")

router = APIRouter(tags=["SignalMapping"], dependencies=[Depends(require_role(OT_ENGINEER))])


@router.get("/signal-mapping/plants-for-engineer", operation_id="PlantsForEngineer",
            response_model=list[PlantsForEngineerRow], responses=LIST_ERRORS, summary="List the PlantsForEngineer rows.")
def plants_for_engineer(store: Store, plant_id: str | None = uuid_query("plantId")):
    rows = store.list(PLANTS_FOR_ENGINEER, filters(PlantId=("plantId", plant_id)))
    return [PlantsForEngineerRow.model_validate(r) for r in rows]
