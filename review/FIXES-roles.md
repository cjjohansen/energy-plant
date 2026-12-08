# The role change: CJ's answers applied to the model (emf-zh56e.15, .18, .19, .22)

Cartographer, kairos-author skill (§2, §3, §3.1, §4, §4.1, §5, §6, §6b, §7) to change the model,
kairos-review skill (§2, §2.1, §3.1, §4.1, §4.2, §4.5) to check it, tessera skill (§1, §2, §4) for the
Tessera file. Only the model folder and this file changed; `app/` and `python-read-side/` are untouched.
A Rover regenerates the app and implements the deciders next.

## Result

- `node dsl/kairos/tools/validate.mjs model/strandvig.kairos.yml` -> exit 0:
  `checked: 41 slices, 199 tests, 25 events, 31 views; rules: 112 run, 4 skipped (target prototype)`,
  0 errors, 0 warnings, complete 41 of 41, 3 info (M5 on the three ERP translations, as before).
- `node dsl/kairos/tools/sweep.mjs` -> exit 0, `Information completeness: complete`.
- Factory check (`--checks factory/kairos-checks/factory-support.mjs`) -> 0 refusals, 161 F57 notices
  (was 124; the new events add concurrency notices of the same kind).
- `node dsl/tessera/tools/validate.mjs model/strandvig.tessera.yml` -> exit 0: 0 errors, 26 warnings,
  all T7 (proposals that wait for CJ, listed in `model/TESSERA-REVIEW-phase-6.md`, "After the role change").
- Board rendered (`model/strandvig.board.html`); mockups regenerated for all 21 screens
  (`model/assets/`, the asset manager on a desktop).

## A. Roles (card emf-zh56e.19)

| CJ's answer | in the model |
| --- | --- |
| Q1: the asset manager sees assets and tags, and may remove the mapping of a tag whose asset is decommissioned; mapping stays with the control engineer | new actor **AssetManager** (role `asset-manager`); screens AssetManagerTagList, AssetManagerTagsToMap, AssetManagerAssetList; new command slice **UnmapTagOfDecommissionedAsset** (rules SIG-011, SIG-012; errors TagUnknown, TagNotMappedToThisAsset, AssetInService) records the new event **TagUnmappedFromDecommissionedAsset** |
| Q2: no approval; the asset manager sees every change on the tag | new view **TagMappingChanges** (one row per mapping change: who, when, why) on the asset manager's Tags screen; `changeId` added to TagMappedToAsset, TagUnmapped and the new event |
| Q3: the control engineer retries and dismisses; the planner may retry, not dismiss | new command slice **RetryParkedSignalAsPlanner** (rule MNT-020) records **SignalRetriedByPlanner**; the planner's Needs attention gets the view **ParkedSignalsForPlanner** |
| Q4: only the planner retries and withdraws; the control engineer only sees failed requests | new query slice **EngineerNeedsAttention** (view FailedWorkRequestsForEngineer), no task |
| Q5: no operations role | nothing added |

Why two new events. A Kairos command has the role of one actor (spec-v0 §3.1), and one slice records
each event (K13). So the asset manager's removal and the planner's retry are slices and events of
their own. Their readers read both events alike: the tag views, Tags to map, the published
TagMappingRemoved (one message, two triggers), the three triage to-do lists, the parked lists, and the
deciders of UnmapTag, RetryParkedSignal and DismissParkedSignal. The language gap is the bead
"Kairos: a command that two roles may send" (emf-oe5w8).

## B. Screens per role (card emf-zh56e.15)

Each role has its own screen slice with its own copy of the views (slices do not share views):

| screen | control engineer | planner | asset manager |
| --- | --- | --- | --- |
| Assets (S6) | ItAssets (as before) | **PlannerAssets** | **AssetManagerAssets** |
| Signals (S7) | **EngineerSignals** | MaintenanceSignals (as before) | - |
| Needs attention (S9) | **EngineerNeedsAttention** (failed requests, read only) | NeedsAttention (failed requests and, new, parked signals) | - |
| Tags, Tags to map (S1-S3) | OtTags, TagsWaitingForAnAsset | - | **AssetManagerTags**, **AssetManagerTagsToMap** |

## C. Alarm returned to normal (card emf-zh56e.22)

- The SCADA publishes **AlarmReturnedToNormal** (binding `ot.scada.alarms`, routing key
  `alarm.returned-to-normal`). The translation **TakeInAlarmReturnToNormal** records
  **AlarmReturnToNormalReceived** on the signal and the work request the alarm opened or joined
  (rule MNT-018).
- The work request shows it as information: `returnedToNormalAt` on WorkRequestRows and
  WorkRequestDetail, and `lastJoinedAt` on the detail (a later join says the alarm came back). The
  signal detail shows `returnedToNormalAt` and `returnedToNormalValue`.
- Rule **MNT-019**: a return to normal never changes a work request. Tests that cite it:
  JoinOpenWorkRequest/JoinsTheOpenRequestAfterTheAlarmWentBackToNormal,
  SendWorkRequestAgain/SendsAgainAfterTheAlarmWentBackToNormal,
  FailUnansweredWorkRequest/FailsWhenTheAlarmWentBackToNormalBetweenTheSends,
  RetryWorkRequest/RetriesAFailedRequestWhoseAlarmWentBackToNormal,
  WithdrawWorkRequest/RejectsARequestWhoseAlarmWentBackToNormal,
  NoteWorkOrderClosed/ClosesTheRequestOnlyWhenTheErpClosesItsWorkOrder,
  WorkRequests/ShowsThatTheAlarmWentBackToNormalAndKeepsTheStatus and
  WorkRequests/ShowsThatTheAlarmCameBackAfterItWentBackToNormal.

## D. Tessera (card emf-zh56e.18)

All 63 proposal nodes of the 14 groups are `by: asked` ("CJ 2026-11-27: accepted the proposal").
Question 3: the IT asset manager persona is now `AssetManager`, linked to its own actor. The file was
derived again for the changed model; the new decisions are proposals (see the Tessera review).

## Slices and deciders the Rover must touch

- **New deciders:** UnmapTagOfDecommissionedAsset, RetryParkedSignalAsPlanner, TakeInAlarmReturnToNormal.
- **Changed deciders:** MapTagToAsset and UnmapTag (generate `changeId`; UnmapTag also folds
  TagUnmappedFromDecommissionedAsset), RetryParkedSignal and DismissParkedSignal (fold
  SignalRetriedByPlanner).
- **Deciders with new tests only** (the logic should already pass): JoinOpenWorkRequest,
  OpenWorkRequest, SendWorkRequestAgain, FailUnansweredWorkRequest, RetryWorkRequest,
  WithdrawWorkRequest, NoteWorkOrderClosed.
- **To-do lists and views changed:** SignalsToJoin, SignalsToPark, SignalsToOpen, ParkedSignals,
  Tags, TagDetail, TagsWithoutAsset, Signals, SignalDetail, WorkRequestRows, WorkRequestDetail;
  publication TagMappingRemoved (second trigger).
- **New query slices:** AssetManagerTags, AssetManagerTagsToMap, PlannerAssets, AssetManagerAssets,
  EngineerSignals, EngineerNeedsAttention.
- The contracts in `contracts/` (OpenAPI, AsyncAPI, JSON Schema) are not regenerated here.

## Decided (product details; CJ can reverse each)

- Decided: UnmapTagOfDecommissionedAsset / command: the asset manager names the asset too (picked from
  the tag row), so a link the control engineer moved meanwhile is not removed; reverse by loading the
  tag's asset from its latest mapping.
- Decided: UnmapTagOfDecommissionedAsset / SIG-011: SIG-012 is checked first, so an asset the ERP never
  published gives TagNotMappedToThisAsset; reverse by a separate AssetUnknown error.
- Decided: TagMappingChanges / view: rows are never removed; reverse by a remove read.
- Decided: TagDetail / fields: the asset manager's removal has its own three fields
  (outOfServiceUnmap...), because a view field has no null start value for two sources; reverse by one
  field set once the language has one.
- Decided: TakeInAlarmReturnToNormal / MNT-018: a return to normal of an alarm with no work request
  (in triage, parked, dismissed), of an unknown alarm, or a second delivery records nothing; reverse by
  noting it on the signal alone.
- Decided: EngineerNeedsAttention / view: the control engineer's copy holds only the failed requests;
  the engineer's parked signals stay on Parked signals; reverse by a copy of the parked list.
- Decided: RetryParkedSignalAsPlanner / MNT-020: the retry does not check the mapping, as MNT-008.
- Decided: TagMappingChanges / field: the reason column is called `reason`, not `why`, because the
  Tessera draft reads a field named `why` as its own note (bead emf-t1iwb).
