"""Query slice TagTrends (context Measurements): a planner sees the latest value and the alarm limits of each tag, and
the values of a tag for its trend (screen TagTrendList). Views TagSeries, TagSeriesDetail and TagValues.
Role: maintenance-planner. C#: app/src/Measurements/TagTrends/TagTrends.cs."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import MAINTENANCE_PLANNER, require_role
from ..filters import uuid_path
from ..models import TagSeriesDetailRow, TagSeriesRow, TagValuesRow
from ..store import View
from ._common import DETAIL_ERRORS, LIST_ERRORS, Store, filters, not_found, uuid_query

TAG_SERIES = View("TagSeriesRow", "SeriesId")
TAG_SERIES_DETAIL = View("TagSeriesDetailRow", "SeriesId")
TAG_VALUES = View("TagValuesRow", "SampleId")

router = APIRouter(tags=["Measurements"], dependencies=[Depends(require_role(MAINTENANCE_PLANNER))])


@router.get("/measurements/tag-series", operation_id="TagSeries", response_model=list[TagSeriesRow],
            responses=LIST_ERRORS, summary="List the TagSeries rows.")
def tag_series(store: Store, series_id: str | None = uuid_query("seriesId")):
    rows = store.list(TAG_SERIES, filters(SeriesId=("seriesId", series_id)))
    return [TagSeriesRow.model_validate(r) for r in rows]


@router.get("/measurements/tag-series-detail/{seriesId}", operation_id="TagSeriesDetail",
            response_model=TagSeriesDetailRow, responses=DETAIL_ERRORS, summary="Get one TagSeriesDetail row by seriesId.")
def tag_series_detail(seriesId: str, store: Store):
    row_id = uuid_path(seriesId)
    row = store.load(TAG_SERIES_DETAIL, row_id) if row_id else None
    return TagSeriesDetailRow.model_validate(row) if row else not_found()


@router.get("/measurements/tag-values", operation_id="TagValues", response_model=list[TagValuesRow],
            responses=LIST_ERRORS, summary="List the TagValues rows.")
def tag_values(store: Store, sample_id: str | None = uuid_query("sampleId"), series_id: str | None = uuid_query("seriesId")):
    rows = store.list(TAG_VALUES, filters(SampleId=("sampleId", sample_id), SeriesId=("seriesId", series_id)))
    return [TagValuesRow.model_validate(r) for r in rows]
