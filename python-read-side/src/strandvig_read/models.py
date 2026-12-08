"""The view rows, one Pydantic model per row schema in contracts/openapi.json (components.schemas.*Row).

Each model reads a Marten document (PascalCase keys, as the C# app stores them) and writes the JSON of the C#
endpoint (camelCase keys). tests/test_openapi_match.py checks that every model has exactly the properties of its
OpenAPI schema, with the same required and nullable parts.

An LLM agent wrote these from openapi.json (45 small models; a role's copy of a view subclasses the first one), checked by the OpenAPI match test and the
contract test; the C# row classes are in app/src/<Context>/<Slice>/.
Times stay strings: the C# app writes an Instant as ISO-8601 in UTC with a Z (NodaTime ExtendedIso, up to nine
fraction digits) and a LocalDate as yyyy-MM-dd. Passing the stored string through keeps the answer equal to the C#
answer; a Python datetime would round to microseconds.
"""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from pydantic import AliasChoices, AliasGenerator, BaseModel, ConfigDict, WithJsonSchema
from pydantic.alias_generators import to_camel, to_pascal

Instant = Annotated[str, WithJsonSchema({"type": "string", "format": "date-time"})]
LocalDate = Annotated[str, WithJsonSchema({"type": "string", "format": "date"})]


def _read_alias(name: str) -> AliasChoices:
    # Marten's document keys are PascalCase; camelCase is accepted too, so a test can build a row from a C# answer.
    return AliasChoices(to_pascal(name), to_camel(name), name)


class Row(BaseModel):
    model_config = ConfigDict(
        alias_generator=AliasGenerator(validation_alias=_read_alias, serialization_alias=to_camel),
        populate_by_name=True,
        frozen=True,
    )


# --- SignalMapping context ---------------------------------------------------------------------------------------


class TagsRow(Row):
    """list-view Tags (slice OtTags): one row per tagId."""

    tag_id: UUID
    tag_name: str
    tag_description: str
    engineering_unit: str
    plant_code: str
    mapped: bool
    asset_id: UUID | None = None
    asset_number: str | None = None
    asset_name: str | None = None


class MappedAssetStatusRow(Row):
    """list-view MappedAssetStatus (slice OtTags): one row per assetId."""

    asset_id: UUID
    asset_number: str
    decommissioned: bool


class TagDetailRow(Row):
    """single-view TagDetail (slice OtTags): one row per tagId."""

    tag_id: UUID
    tag_name: str
    tag_description: str
    engineering_unit: str
    plant_code: str
    configured_at: Instant
    mapped: bool
    asset_number: str | None = None
    asset_name: str | None = None
    functional_location: str | None = None
    mapped_by: str | None = None
    mapped_at: Instant | None = None
    note: str | None = None
    unmap_reason: str | None = None
    unmapped_by: str | None = None
    unmapped_at: Instant | None = None
    out_of_service_unmap_reason: str | None = None
    out_of_service_unmapped_by: str | None = None
    out_of_service_unmapped_at: Instant | None = None


class TagsWithoutAssetRow(Row):
    """list-view TagsWithoutAsset (slice TagsWaitingForAnAsset): one row per tagId."""

    tag_id: UUID
    tag_name: str
    plant_code: str
    waiting_since: Instant


class AssetsRow(Row):
    """list-view Assets (slice ItAssets): one row per assetId."""

    asset_id: UUID
    asset_number: str
    asset_name: str
    functional_location: str
    asset_class: str
    plant_code: str
    decommissioned: bool


class AssetDetailRow(Row):
    """single-view AssetDetail (slice ItAssets): one row per assetId."""

    asset_id: UUID
    asset_number: str
    asset_name: str
    functional_location: str
    asset_class: str
    plant_code: str
    registered_on: LocalDate
    decommissioned_on: LocalDate | None = None


class TagMappingChangesRow(Row):
    """list-view TagMappingChanges (slice AssetManagerTags): one row per changeId (a mapping, an unmapping or an
    asset manager's removal). Rows are never removed."""

    change_id: UUID
    tag_id: UUID
    tag_name: str
    change: str
    asset_number: str
    changed_by: str
    changed_at: Instant
    reason: str | None = None


# The asset manager's and the planner's copies of the SignalMapping views (slices do not share views, card
# emf-zh56e.15): the same rows under their own names, so their own tables mt_doc_<name>.


class TagsForAssetManagerRow(TagsRow):
    """list-view TagsForAssetManager (slice AssetManagerTags): the same row as Tags."""


class MappedAssetStatusForAssetManagerRow(MappedAssetStatusRow):
    """list-view MappedAssetStatusForAssetManager (slice AssetManagerTags): the same row as MappedAssetStatus."""


class TagDetailForAssetManagerRow(TagDetailRow):
    """single-view TagDetailForAssetManager (slice AssetManagerTags): the same row as TagDetail."""


class TagsWithoutAssetForAssetManagerRow(TagsWithoutAssetRow):
    """list-view TagsWithoutAssetForAssetManager (slice AssetManagerTagsToMap): the same row as TagsWithoutAsset."""


class AssetsForAssetManagerRow(AssetsRow):
    """list-view AssetsForAssetManager (slice AssetManagerAssets): the same row as Assets."""


class AssetDetailForAssetManagerRow(AssetDetailRow):
    """single-view AssetDetailForAssetManager (slice AssetManagerAssets): the same row as AssetDetail."""


class AssetsForPlannerRow(AssetsRow):
    """list-view AssetsForPlanner (slice PlannerAssets): the same row as Assets."""


class AssetDetailForPlannerRow(AssetDetailRow):
    """single-view AssetDetailForPlanner (slice PlannerAssets): the same row as AssetDetail."""


# --- Maintenance context -----------------------------------------------------------------------------------------


class SignalsRow(Row):
    """list-view Signals (slice MaintenanceSignals): one row per signalId."""

    signal_id: UUID
    signal_kind: str
    tag_name: str
    problem_code: str
    priority: int
    title: str
    observed_at: Instant
    outcome: str
    asset_number: str | None = None


class SignalDetailRow(Row):
    """single-view SignalDetail (slice MaintenanceSignals): one row per signalId."""

    signal_id: UUID
    signal_kind: str
    source_ref: str
    tag_name: str
    problem_code: str
    priority: int
    title: str
    observed_at: Instant
    received_at: Instant
    measured_value: float | None = None
    unit: str | None = None
    limit_value: float | None = None
    severity_zone: str | None = None
    recommendation: str | None = None
    analyst: str | None = None
    outcome: str
    dismiss_reason: str | None = None
    opened_work_request_id: UUID | None = None
    joined_work_request_id: UUID | None = None
    returned_to_normal_at: Instant | None = None
    returned_to_normal_value: float | None = None


class ParkedSignalsRow(Row):
    """list-view ParkedSignals (slice ParkedSignalList): one row per signalId."""

    signal_id: UUID
    tag_name: str
    problem_code: str
    priority: int
    title: str
    signal_kind: str
    observed_at: Instant
    parked_at: Instant


class WorkRequestRowsRow(Row):
    """list-view WorkRequestRows (slice WorkRequests): one row per workRequestId."""

    work_request_id: UUID
    asset_number: str
    functional_location: str
    tag_name: str
    problem_code: str
    priority: int
    title: str
    opened_at: Instant
    occurrences: int
    attempt: int
    status: str
    work_order_number: str | None = None
    returned_to_normal_at: Instant | None = None


class WorkRequestDetailRow(Row):
    """single-view WorkRequestDetail (slice WorkRequests): one row per workRequestId."""

    work_request_id: UUID
    signal_id: UUID
    signal_kind: str
    asset_number: str
    functional_location: str
    tag_name: str
    problem_code: str
    priority: int
    title: str
    observed_at: Instant
    opened_at: Instant
    occurrences: int
    attempt: int
    status: str
    work_order_number: str | None = None
    planner_group: str | None = None
    decline_reason: str | None = None
    withdraw_reason: str | None = None
    closing_text: str | None = None
    closed_work_order_number: str | None = None
    erp_closed_at: Instant | None = None
    returned_to_normal_at: Instant | None = None
    last_joined_at: Instant | None = None


class FailedWorkRequestsRow(Row):
    """list-view FailedWorkRequests (slice NeedsAttention): one row per workRequestId."""

    work_request_id: UUID
    tag_name: str
    problem_code: str
    asset_number: str
    why: str
    reason_code: str | None = None
    since: Instant


# The control engineer's and the planner's copies of the Maintenance views (card emf-zh56e.15).


class SignalsForEngineerRow(SignalsRow):
    """list-view SignalsForEngineer (slice EngineerSignals): the same row as Signals."""


class SignalDetailForEngineerRow(SignalDetailRow):
    """single-view SignalDetailForEngineer (slice EngineerSignals): the same row as SignalDetail."""


class FailedWorkRequestsForEngineerRow(FailedWorkRequestsRow):
    """list-view FailedWorkRequestsForEngineer (slice EngineerNeedsAttention): the same row as FailedWorkRequests."""


class ParkedSignalsForPlannerRow(ParkedSignalsRow):
    """list-view ParkedSignalsForPlanner (slice NeedsAttention): the same row as ParkedSignals."""


# --- Plant overview, asset timeline, KPIs and trends (emf-sf0gb, regenerated in emf-bmh2k.4) --------------------


class PlantsRow(Row):
    """list-view Plants (slice PlantOverview): one row per plantId."""

    plant_id: UUID
    plant_code: str
    plant_name: str
    latitude: float
    longitude: float


class PlantDetailRow(PlantsRow):
    """single-view PlantDetail (slice PlantOverview): one row per plantId."""

    known_at: Instant


class AssetTreeRow(Row):
    """list-view AssetTree (slice PlantOverview): one row per assetId, with its parent functional location."""

    asset_id: UUID
    asset_number: str
    asset_name: str
    asset_class: str
    plant_code: str
    area_location: str
    functional_location: str
    parent_functional_location: str
    latitude: float
    longitude: float
    decommissioned: bool


class MappingChangesOfAssetsRow(Row):
    """list-view MappingChangesOfAssets (slice AssetMappingChanges): one row per changeId."""

    change_id: UUID
    asset_id: UUID
    asset_number: str
    tag_id: UUID
    tag_name: str
    change: str
    changed_by: str
    changed_at: Instant
    reason: str | None = None


class AssetWorkRequestStepsRow(Row):
    """list-view AssetWorkRequestSteps (slice AssetTimeline): one row per workRequestId, the time of each step."""

    work_request_id: UUID
    asset_id: UUID
    asset_number: str
    tag_name: str
    problem_code: str
    priority: int
    title: str
    signal_kind: str
    observed_at: Instant
    opened_at: Instant
    work_order_number: str | None = None
    work_order_created_at: Instant | None = None
    sent_again_at: Instant | None = None
    sent_third_time_at: Instant | None = None
    failed_at: Instant | None = None
    declined_at: Instant | None = None
    decline_reason: str | None = None
    retried_at: Instant | None = None
    withdrawn_at: Instant | None = None
    withdraw_reason: str | None = None
    closed_at: Instant | None = None
    closing_text: str | None = None


class AssetSignalsRow(Row):
    """list-view AssetSignals (slice AssetTimeline): one row per signalId that opened or joined a work request."""

    signal_id: UUID
    asset_id: UUID
    work_request_id: UUID
    tag_name: str
    problem_code: str
    outcome: str
    triaged_at: Instant
    title: str | None = None
    observed_at: Instant | None = None
    returned_to_normal_at: Instant | None = None


class MaintenanceCountsRow(Row):
    """global view MaintenanceCounts (slice MaintenanceKpis): one row for the whole context, id "MaintenanceCounts"."""

    id: str
    open_work_requests: int
    closed_work_requests: int


class WorkRequestKpiRowsRow(Row):
    """list-view WorkRequestKpiRows (slice MaintenanceKpis): one row per workRequestId; the screen counts the KPIs."""

    work_request_id: UUID
    asset_id: UUID
    plant_code: str
    area_location: str
    priority: int
    observed_at: Instant
    opened_at: Instant
    open: bool
    waiting_on_erp: bool
    work_order_created_at: Instant | None = None
    closed_at: Instant | None = None
    minutes_to_work_order: int | None = None
    minutes_to_close: int | None = None


# --- Alarm status on the map and the role copies of the rich screens (emf-bmh2k.3, regenerated in emf-bmh2k.4) --


class AssetAlarmStatusRow(Row):
    """list-view AssetAlarmStatus (slice AssetAlarms): one row per assetId with a mapped tag, its place and its alarm
    status ("open alarm", "open work request" or "normal"; the C# Logic file counts them)."""

    asset_id: UUID
    asset_number: str
    asset_name: str
    plant_code: str
    area_location: str
    functional_location: str
    latitude: float
    longitude: float
    open_work_requests: int
    active_alarms: int
    alarm_status: str


class AssetAlarmStatusForEngineerRow(AssetAlarmStatusRow):
    """list-view AssetAlarmStatusForEngineer (slice EngineerAssetAlarms): the same row as AssetAlarmStatus."""


class PlantsForEngineerRow(PlantsRow):
    """list-view PlantsForEngineer (slice EngineerPlantOverview): the same row as Plants."""


class MappingChangesOfAssetsForEngineerRow(MappingChangesOfAssetsRow):
    """list-view MappingChangesOfAssetsForEngineer (slice EngineerAssetMappingChanges): the same row as
    MappingChangesOfAssets."""


class AssetWorkRequestStepsForEngineerRow(AssetWorkRequestStepsRow):
    """list-view AssetWorkRequestStepsForEngineer (slice EngineerAssetTimeline): the same row as AssetWorkRequestSteps."""


class AssetSignalsForEngineerRow(AssetSignalsRow):
    """list-view AssetSignalsForEngineer (slice EngineerAssetTimeline): the same row as AssetSignals."""


class AssetTreeForAssetManagerRow(AssetTreeRow):
    """list-view AssetTreeForAssetManager (slice AssetManagerAssetTree): the same row as AssetTree."""


class AssetWorkRequestStepsForAssetManagerRow(AssetWorkRequestStepsRow):
    """list-view AssetWorkRequestStepsForAssetManager (slice AssetManagerAssetTimeline): the same row as
    AssetWorkRequestSteps."""


class AssetSignalsForAssetManagerRow(AssetSignalsRow):
    """list-view AssetSignalsForAssetManager (slice AssetManagerAssetTimeline): the same row as AssetSignals."""


# --- Measurements context ------------------------------------------------------------------------------------------


class TagSeriesRow(Row):
    """list-view TagSeries (slice TagTrends): one row per seriesId, with the latest value and the alarm limits."""

    series_id: UUID
    tag_name: str
    tag_description: str
    engineering_unit: str
    plant_code: str
    hi_limit: float | None = None
    hi_hi_limit: float | None = None
    lo_limit: float | None = None
    lo_lo_limit: float | None = None
    latest_value: float | None = None
    latest_sampled_at: Instant | None = None


class TagSeriesDetailRow(TagSeriesRow):
    """single-view TagSeriesDetail (slice TagTrends): one row per seriesId."""

    configured_at: Instant


class TagValuesRow(Row):
    """list-view TagValues (slice TagTrends): one row per sampleId, the points of a trend, with the alarm limits of
    its series (a matched read on seriesId, emf-bmh2k.3), so the trend chart draws the limit lines."""

    sample_id: UUID
    series_id: UUID
    tag_name: str
    value: float
    engineering_unit: str
    sampled_at: Instant
    hi_limit: float | None = None
    hi_hi_limit: float | None = None
    lo_limit: float | None = None
    lo_lo_limit: float | None = None
