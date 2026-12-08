# Rich UI 2: alarm status on the map, limit lines on the trend, rich screens for Mette and Sofie (emf-bmh2k.3)

Cartographer, kairos-author skill (§2, §3, §3.1, §4.1, §5, §6, §6b, §7) to change the model,
kairos-review skill (§2, §2.1, §3.1, §4.1, §4.2, §4.4, §4.6) to check it, tessera skill (§1, §2, §3, §4
review, §7) for the Tessera file. CJ accepted every recommendation on card emf-bmh2k.3 (2026-11-27).
The two model beads emf-bmh2k.5 and emf-bmh2k.7 are folded in. Only `model/` and this file changed;
`app/`, `python-read-side/`, `python-nicegui/` and `lovable/` are untouched. A Rover regenerates next.

## Result

- `node dsl/kairos/tools/validate.mjs model/strandvig.kairos.yml` -> exit 0:
  `checked: 56 slices, 230 tests, 28 events, 51 views; rules: 112 run, 4 skipped (target prototype)`,
  0 errors, 0 warnings, complete 56 of 56, 4 info (the same M5 info as before).
- `node dsl/kairos/tools/sweep.mjs` -> exit 0, `Information completeness: complete`.
- Factory check (`--checks factory/kairos-checks/factory-support.mjs`) -> **2 refusals**, 154 F57 notices.
  Both refusals are F47 on StartTagSeries / StartsTheSeriesOfTheVibrationTagOfPump3 (`loLimit: null`,
  `loLoLimit: null` in `when`): the factory gap emf-825ns. See "The F47 gap" below.
- `node dsl/tessera/tools/validate.mjs model/strandvig.tessera.yml` -> exit 0, 0 errors, 0 warnings,
  0 open questions, no proposal waiting.
- Board rendered (`model/strandvig.board.html`, 56 slices). Glossary: Active alarm, Alarm status (new);
  Latest value and Plant overview (changed).

## What the card asked, and where it is

| ask | in the model |
| --- | --- |
| Q1: accept rich screen proposals 25-37 | Tessera: every proposal is `by: asked` ("CJ 2026-11-27: accepted the proposal (card emf-bmh2k.3, question 1)"); 36 with limit lines (Q3) |
| Q2: alarm status per asset, coloured pins | new query slice **AssetAlarms** (Maintenance, planner, screen AssetAlarmMap), view **AssetAlarmStatus**: one row per asset with a mapped tag, its place, `openWorkRequests`, `activeAlarms` and `alarmStatus` (open alarm / open work request / normal), all three computed by hand (the descriptions state the rule). The Map colours the pins by `alarmStatus`. Planner's menu: Asset alarms after Plant overview |
| Q3: alarm limits on the trend | **TagValues** follows its series' TagSeriesStarted by `seriesId` (matched read, spec §8.5): `hiLimit`, `hiHiLimit`, `loLimit`, `loLoLimit` on every point. The TrendChart names them in `limits` |
| Q4: Mette (map, asset timeline, tablet) | **EngineerPlantOverview** (PlantsForEngineer, Map), **EngineerAssetAlarms** (AssetAlarmStatusForEngineer, Map), **EngineerAssetTimeline** (two Timelines), **EngineerAssetMappingChanges** (Timeline) |
| Q4: Sofie (asset tree, asset timeline) | **AssetManagerAssetTree** (AssetTreeForAssetManager, Tree by functional location), **AssetManagerAssetTimeline** (two Timelines); her mapping changes stay TagMappingChanges |
| every Timeline and TrendChart names its sort field | `rich.sort` on all 9 Timelines and the TrendChart |

To get the asset's place and name into Maintenance, the values flow hop by hop:
ItAssetKnown.latitude/longitude -> TagMappedToAsset (+ latitude, longitude) -> published TagMapped
(+ assetName, latitude, longitude) -> AssetForTagNoted (+ assetName, latitude, longitude). So that the
status view can read the events that end a request or an alarm (K31), `assetId` (copied from
WorkRequestOpened) is now on WorkRequestRetried, WorkRequestFailed, WorkRequestDeclined,
WorkRequestClosed and AlarmReturnToNormalReceived.

## The two model beads

| bead | fix |
| --- | --- |
| emf-bmh2k.5 | StartsTheSeriesOfTheVibrationTagOfPump3 states `loLimit: null, loLoLimit: null` in `when` |
| emf-bmh2k.7 | TagValueReceived is tagged by `seriesId` only, not by `tagName`. TakeInTagValue loads only the tag's TagSeriesStarted (one event), and two values of one tag in flight no longer conflict (ADR-0124: a boundary conflicts only with later events of its tag values). MSR-003 (a value kept once) is retired with its test IgnoresAValueItAlreadyKept; the number is not reused. TagSeries and TagSeriesDetail now keep the value with the **newest sampledAt** (computed by hand), the reversal the earlier Decided line named; the test gives a late 06:00 value after 06:30 and still expects 06:30 |

## Decided (product details; CJ can reverse each)

- Decided: AssetAlarmStatus / N10: a row starts with the first mapped tag of the asset and stays when its tags are unmapped; reverse by a remove read.
- Decided: AssetAlarmStatus / N20: an asset with no mapped tag has no pin on the alarm map; the asset tree shows it; reverse by rows from SignalMapping through a published message.
- Decided: AssetAlarmStatus / N20: open work requests count as MaintenanceCounts does (retried counts again, failed, declined and closed end it); a joined signal has the kind of its request; reverse in the description.
- Decided: AssetAlarmStatus / N20: the status order is open alarm, then open work request, then normal; reverse in the description.
- Decided: TakeInTagValue / MSR-003: retired; a re-delivered value is kept again as a second point at the same time and value; reverse by a sample id from the historian as a second tag and a rule on it.
- Decided: TagSeries / N20: the latest value is the value with the newest sample time; reverse by the value taken in last.
- Decided: EngineerPlantOverview / N3: no plant detail and no asset tree for the engineer; reverse by copies of PlantDetail and AssetTree.
- Decided: AssetManagerAssetTimeline / N3: Sofie's mapping changes on her timeline are her TagMappingChanges rows by asset number; reverse by a copy of MappingChangesOfAssets.
- Decided: Tessera / words: Asset alarms (/asset-alarms), Asset tree (/asset-tree); the engineer's and the asset manager's copies use the planner's words and paths.

## The F47 gap (emf-825ns): read before you regenerate

The factory support check refuses a `null` in a translation's `when` for an optional field of a foreign
message (F47, "the value is null on a field that is not optional"), although the message and the
command mark the field optional. Writing the field out is the correct form (spec-v0 §11: an omitted
`when` field takes an example or an arbitrary value; that is why the generated test sent 0 and failed,
emf-bmh2k.5). No form the factory accepts says the same thing, so the model keeps the nulls. Until
emf-825ns is fixed, the factory may skip StartTagSeries (a refusal skips the slice). Fix emf-825ns
first, or regenerate and check that StartTagSeries is still generated.

## For the Rover who regenerates

Deciders (command, translation and automation slices) whose tests or events changed:

| slice | change |
| --- | --- |
| MapTagToAsset | copy `latitude`, `longitude` from ItAssetKnown onto TagMappedToAsset |
| NoteTagMapped | carry `assetName`, `latitude`, `longitude` from the message onto AssetForTagNoted |
| TakeInAlarmReturnToNormal | copy `assetId` from the WorkRequestOpened of the request the alarm opened or joined |
| FailUnansweredWorkRequest | copy `assetId` from WorkRequestOpened |
| NoteWorkOrderDeclined | copy `assetId` from WorkRequestOpened |
| RetryWorkRequest | copy `assetId` from WorkRequestOpened |
| NoteWorkOrderClosed | copy `assetId` from WorkRequestOpened |
| StartTagSeries | test states the empty low limits (see the F47 gap) |
| TakeInTagValue | TagValueReceived has tag `seriesId` only; the decider folds TagSeriesStarted only; MSR-003 and its test are gone |

Publication: PublishTagMapped (message TagMapped + `assetName`, `latitude`, `longitude`).

Query slices: TagTrends changed (TagSeries and TagSeriesDetail: `latestValue` and `latestSampledAt`
by hand, newest sampledAt; TagValues: four limit fields by matched read on `seriesId`). New:
AssetAlarms, EngineerAssetAlarms, EngineerPlantOverview, EngineerAssetTimeline,
EngineerAssetMappingChanges, AssetManagerAssetTree, AssetManagerAssetTimeline. AssetAlarmStatus and
AssetAlarmStatusForEngineer have three fields computed by hand (their descriptions; the tests expect
1/1/open alarm, 1/0/open work request, 0/0/normal, and a retry counting again). The by-hand counts hold
over every event of the asset, also when a second AssetForTagNoted of the asset makes the row again.

Outside the model: `contracts/` and the seed need the new TagMapped fields; the event store holds
TagValueReceived events tagged by `tagName` from the old model (a fresh database avoids a mix).

## Not verified

- Not verified: generate, build and the slice gate of the regenerated app (out-of-scope: the Rover's step).
