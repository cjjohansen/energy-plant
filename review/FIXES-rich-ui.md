# Rich UI: plants, asset tree, asset timeline, KPIs and trends in the model (emf-sf0gb)

Cartographer, kairos-author skill (§2, §3, §3.1, §4, §4.1, §5, §6, §6b, §7) to change the model,
kairos-review skill (§2, §2.1, §3.1, §4.1, §4.2, §4.3, §4.4, §4.6) to check it. Epic emf-bmh2k (CJ
2026-11-27: a realistic IT/OT maintenance app shows a map, the asset hierarchy, an asset timeline, KPIs
and trends). The two phase 9 model bugs are folded in (emf-4217f, emf-aew5l). Only `model/` and this file
changed; `app/`, `python-read-side/` and `python-nicegui/` are untouched. A Rover regenerates next.

## Result

- `node dsl/kairos/tools/validate.mjs model/strandvig.kairos.yml` -> exit 0:
  `checked: 49 slices, 221 tests, 28 events, 42 views; rules: 112 run, 4 skipped (target prototype)`,
  0 errors, 0 warnings, complete 49 of 49, 4 info (M5 on the ERP translations and on
  TakeInAlarmReturnToNormal for the new AssetSignals view: a translation cannot prove the row).
- `node dsl/kairos/tools/sweep.mjs` -> exit 0, `Information completeness: complete`.
- Factory check (`--checks factory/kairos-checks/factory-support.mjs`) -> 0 refusals, 155 F57 notices
  (was 161). One refusal (F47) was cleared with a form of the same meaning; the gap is emf-825ns.
- `node dsl/tessera/tools/validate.mjs model/strandvig.tessera.yml` -> exit 0, 0 errors, 0 warnings,
  after `tessera-draft` derived the five new screens (additions only; the answered decisions stay).
  Placing them on a plant overview surface is emf-hi25p.
- Glossary: 17 new terms first (Coordinates, Area, Parent functional location, Asset tree, Asset
  timeline, Plant overview, KPI, Backlog age, Time to work order, Time to close, Waiting on the ERP,
  Measurements, Series, Tag value, Latest value, Trend, Alarm limit).
- Board rendered (`model/strandvig.board.html`, 49 slices).

## What the bead asked, and where it is

| ask | in the model |
| --- | --- |
| (1) asset location and functional location path, plant coordinates | `Erp.AssetRegistered` + `areaLocation`, `parentFunctionalLocation`, `latitude`, `longitude`, carried into ItAssetKnown. New `Erp.PlantRegistered` (plantCode, plantName, latitude, longitude) -> translation **TakeInPlant** -> **PlantKnown** (SignalMapping mints `plantId`; rule SIG-013) |
| (2) the asset hierarchy as a tree | query slice **PlantOverview** (planner, screen PlantMap): views **Plants**, **PlantDetail**, **AssetTree** (one node per asset with `parentFunctionalLocation`, plant and area codes, coordinates, decommissioned) |
| (3) asset timeline | query slice **AssetTimeline** (Maintenance, planner): **AssetWorkRequestSteps** (one row per work request of an asset, with the time of each step: opened, work order, sends, failed, declined, retried, withdrawn, closed) and **AssetSignals** (each signal that opened or joined a request, with its return to normal). Mapping changes are SignalMapping facts, so they are a slice of their own: **AssetMappingChanges** (view **MappingChangesOfAssets**, keyed by changeId, with assetId). The screen merges the three in time order |
| (4) KPIs | query slice **MaintenanceKpis** (planner, screen KpiPanel): global view **MaintenanceCounts** (openWorkRequests, closedWorkRequests) and **WorkRequestKpiRows** (plantCode, areaLocation, priority, open, waitingOnErp, minutesToWorkOrder, minutesToClose). Per plant and area, backlog age buckets and the means are counted by the screen from the rows; the map colours pins from the open rows |
| (5) measurements | new context **Measurements**. `Scada.TagConfigured` + optional alarm limits -> translation **StartTagSeries** -> **TagSeriesStarted** (mints `seriesId`; MSR-001). New `Scada.TagValueReported` (15-minute sample) -> translation **TakeInTagValue** -> **TagValueReceived** (MSR-002 only for a tag with a series, MSR-003 once). Query slice **TagTrends**: **TagSeries** (latest value and limits per tag), **TagSeriesDetail**, **TagValues** (the trend points) |

To get plant and area onto work requests, the values flow hop by hop: ItAssetKnown.areaLocation ->
TagMappedToAsset.areaLocation -> published TagMapped (+ plantCode, areaLocation) -> AssetForTagNoted (+
plantCode, areaLocation) -> WorkRequestOpened (+ plantCode, areaLocation). SignalJoinedWorkRequest gets
`assetId` (copied from WorkRequestOpened) so a join shows on the asset's timeline.

Why these shapes. A view reads one context (K8), so the plant overview is five query slices that the
Tessera surface puts on one page. A count per plant and area as a view keyed by the area does not work:
a `create` read replaces the row (spec-v0 §8.4), and the events that end a request do not carry the area.
Backlog age depends on the time of reading, which no view can hold. So the KPIs are rows the screen
counts. Kairos expressions have no minutes between two times, so `minutesToWorkOrder` and
`minutesToClose` are generated fields whose description states the rule (spec-v0 §8.1: computed by hand).

## The two phase 9 bugs

| bug | fix (tests the Rover makes pass) |
| --- | --- |
| emf-4217f: MapTagToAsset refuses to map a tag again to the asset it had before an unmap | **MapsATagAgainToTheAssetItHadBeforeAnUnmap** (gives TagUnmapped, expects TagMappedToAsset) and **RejectsTheDecommissionedAssetAgainAfterTheAssetManagerUnmappedIt** (gives TagUnmappedFromDecommissionedAsset, expects AssetIsDecommissioned). The decider folds both unmap events |
| emf-aew5l: a parked signal retried while its tag has no asset stays waiting for triage | **ParksARetriedSignalAgainWhileItsTagHasNoAsset** (SignalRetried) and **ParksASignalThePlannerRetriedAgainWhileItsTagHasNoAsset** (SignalRetriedByPlanner), each expects SignalParked again. The decider folds both retry events |

## Decided (product details; CJ can reverse each)

- Decided: Measurements / context: its own context, the "time series later" consumer from the interview; reverse by moving its slices into SignalMapping.
- Decided: PlantOverview, AssetMappingChanges, TagTrends, AssetTimeline, MaintenanceKpis / actor: the planner's screens only; reverse by a copy of a slice for another role.
- Decided: AssetTree / N12: area and functional locations without an asset are drawn from the codes, labelled with the code; reverse by an Erp.FunctionalLocationRegistered message with names.
- Decided: AssetTree / N10: a decommissioned asset stays in the tree, flagged; reverse by a remove read.
- Decided: AssetMappingChanges / N20: a tag that moved shows on the new asset's timeline only; reverse by recording the previous asset on TagMappedToAsset.
- Decided: AssetWorkRequestSteps / N20: a step that happens twice shows its last time; reverse by one row per step.
- Decided: AssetSignals / N12: a joined signal shows its problem code and join time, not a title; reverse by copying the title onto SignalJoinedWorkRequest.
- Decided: WorkRequestKpiRows / N20: backlog buckets under 7 days, 7 to 30 days, over 30 days; reverse in the screen.
- Decided: TagSeries / N20: the latest value is the value taken in last (the historian sends in order); reverse by keeping the newest sample time.
- Decided: TagValues / N10: every value is kept (96 a day per tag), the screen asks for the last 24 hours; reverse by dropping old rows in the read side.
- Decided: TakeInPlant / SIG-013, StartTagSeries / MSR-001: a re-published plant or tag is ignored (coordinates and limits too); reverse by a PlantDetailsChanged or TagLimitsChanged fact.
- Decided: TakeInTagValue / MSR-002: a value of a tag with no series is ignored; reverse by keeping such values aside.

The brief listed "measurements and time series to IT" as a later run (01-problem-statement.md); CJ's
epic emf-bmh2k brings it in now.

## For the Rover who regenerates

Deciders (command, translation and automation slices) whose tests or events changed:

| slice | change |
| --- | --- |
| MapTagToAsset | fold TagUnmapped and TagUnmappedFromDecommissionedAsset (emf-4217f); copy `areaLocation` from ItAssetKnown |
| ParkUnmappedSignal | fold SignalRetried and SignalRetriedByPlanner (emf-aew5l) |
| TakeInItAsset | carry `areaLocation`, `parentFunctionalLocation`, `latitude`, `longitude` |
| NoteTagMapped | carry `plantCode`, `areaLocation` from the message |
| OpenWorkRequest | copy `plantCode`, `areaLocation` from AssetForTagNoted |
| JoinOpenWorkRequest | copy `assetId` from WorkRequestOpened |
| TakeInPlant (new) | SIG-013 |
| StartTagSeries (new) | MSR-001 |
| TakeInTagValue (new) | MSR-002, MSR-003; copy `seriesId` from TagSeriesStarted |

Publication: PublishTagMapped (message TagMapped + `plantCode`, `areaLocation`).

Query slices: new PlantOverview, AssetMappingChanges, TagTrends, AssetTimeline, MaintenanceKpis.
WorkRequestKpiRows has two fields computed by hand (`minutesToWorkOrder`, `minutesToClose`, whole
minutes rounded down; the test expects 8, 90 and 4680). No existing view changed.

Outside the model: the bindings sidecar has two new messages (`ot.historian.values` / `tag.value`,
`it.erp.assets` / `plant.registered`); `contracts/` and any simulator that publishes AssetRegistered or
TagConfigured need the new fields. Until the read side is regenerated, the five new planner screens in
the Tessera file show an error state in the NiceGUI app.

## Not verified

- Not verified: generate, build and the slice gate of the regenerated app (out-of-scope: the Rover's step).
