# Phase 4: the review applied (emf-zh56e.4)

Cartographer, kairos-author skill (§2, §3, §4, §5, §6, §6b, §7), one change per finding of
`REVIEW-phase-3.md`, then the validator, the sweep and the factory check again.

## Result

- `node dsl/kairos/tools/validate.mjs model/strandvig.kairos.yml` -> exit 0:
  `checked: 32 slices, 127 tests, 22 events, 17 views; rules: 112 run, 4 skipped (target prototype)`,
  0 errors, 0 warnings, complete 32 of 32, 3 info (M5 on the three ERP translations; each has a test
  for an id nobody sent).
- `node dsl/kairos/tools/sweep.mjs` -> exit 0, `Information completeness: complete` (script part).
- Factory check -> 2 refusals, both F50 on OtTags (target gap, unchanged), 138 F57 notices.
- Board rendered: `model/strandvig.board.html` (32 slices).

## Findings applied

| finding (phase 3) | change |
| --- | --- |
| Tags list shows no asset name | `Tags.assetName` from TagMappedToAsset; three row tests extended |
| Tag of one plant, asset of another | `TagMappedToAsset.plantCode`; rule SIG-009, error TagAndAssetInDifferentPlants, test RejectsAnAssetOfAnotherPlant |
| Signal list shows no asset | `Signals.assetNumber` from WorkRequestOpened; row test extended |
| Parked signals never end for spare tags | new event SignalDismissed, new command slice DismissParkedSignal (rule MNT-017, five tests); ParkedSignals removes on it; Signals and SignalDetail show "dismissed"; RetryParkedSignal refuses a dismissed signal |
| Wake-up time of steps 2 and 3 not tested | WaitsOneHourAfterTheSecondSend, WaitsOneHourAfterTheThirdSend |
| Late decline after a failure | MNT-013 reworded; RecordsALateDeclineAfterTheRequestFailed; NeedsAttention test ShowsTheErpReasonOfALateDecline |
| Created message after the closing | MNT-010 decided line; IgnoresAWorkOrderOfAClosedRequest; WorkRequestDetail.closedWorkOrderNumber |
| Errors without a rule | SIG-010 for UnmapTag.TagUnknown; WorkRequestUnknown cites MNT-014 and MNT-015 |
| Asset list for planners | Decided line in ItAssets (no change in behaviour) |
| Decommissioned asset not told to Maintenance | Decided line in SIG-008 (no change in behaviour) |
| Slice names vs TagMappingRemoved | kept as decided |

## Finding applied differently, with the reason

- **Retry with the asset the tag has now** (phase 3 decided: retry sends the asset noted last). Not
  applied. The retry command holds only the work request id, so its decision cannot load the tag's
  mapping (K27: AssetForTagNoted is tagged by tag, not by work request). Carrying the tag on the
  retry screen and checking it against the request adds a field, a rule and an error to fix a case
  the planner can already handle: withdraw the request; the next signal opens a new one for the
  asset mapped now. Decided line in MNT-014; reverse by carrying the tag on the retry command.

## Left open (customer facts, not product details)

- Which SCADA alarms become work requests (all, or by priority, class or tag)? Meanwhile all do.
- Does the ERP publish WorkOrderCreated, WorkOrderRequestDeclined and WorkOrderClosed, and treat a
  repeated workRequestId as one request? Meanwhile an ERP-side adapter is assumed.
