# Phase 5b: model fixes after the backend (emf-3zh2k, emf-1gvo7)

Cartographer, kairos-author skill (§3, §4, §5, §6, §6b) and kairos-review skill (§2, §2.1, §3.1, §4.1),
after the Rover's phase 5 work. Only the model changed; `app/` is
untouched. A Rover regenerates the app and updates the deciders next.

## Result

- `node dsl/kairos/tools/validate.mjs model/strandvig.kairos.yml` -> exit 0:
  `checked: 32 slices, 143 tests, 22 events, 18 views; rules: 112 run, 4 skipped (target prototype)`,
  0 errors, 0 warnings, complete 32 of 32, 3 info (M5 on the three ERP translations, as before).
- `node dsl/kairos/tools/sweep.mjs` -> exit 0, `Information completeness: complete`.
- Factory check -> `factory: ok`: 0 refusals (was 2, F50 on OtTags), 124 F57 notices (was 138).
- Board rendered: `model/strandvig.board.html`.

## OtTags refused by the factory (emf-3zh2k)

`Tags.assetDecommissioned` was a matched read on `assetId`, which is optional on the row and not a
tag of OtTagKnown, the create of the view (F50). The same information now sits in a second view of
the slice, **MappedAssetStatus** (keyed by assetId; reads ItAssetKnown create, ItAssetDecommissioned
update; fields assetId, assetNumber, decommissioned). The tag list screen shows the two views
together: a Tags row joins the MappedAssetStatus row with its assetId. The test
FlagsATagWhoseAssetWasDecommissioned keeps its name and its meaning: it now expects the Tags rows
and the MappedAssetStatus rows. The other Tags tests lose the `assetDecommissioned` column.
Reverse by moving the flag back onto Tags once the factory builds a matched read on an optional field.

## Decision boundaries (emf-1gvo7)

A decision loads the event types its tests give (spec-v0 §7). Each gap below was a rule the slice
states with no test that gives the event it needs. Each Rover gap is confirmed; two more of the same
kind were found.

| slice | rule | event now loaded | new tests |
| --- | --- | --- | --- |
| WithdrawWorkRequest | MNT-015 | WorkRequestFailed, WorkRequestRetried | WithdrawsAFailedRequest, RejectsARetriedRequestThatWaitsForTheErp (new gap: a retried request waits for the ERP) |
| RetryWorkRequest | MNT-014 | WorkRequestRetried, WorkRequestWithdrawn | RejectsASecondRetry, RetriesARequestThatFailedAgainAfterARetry, RejectsAWithdrawnRequest |
| DismissParkedSignal | MNT-017 | SignalDismissed | RejectsASignalAlreadyDismissed |
| ParkUnmappedSignal | MNT-007 | WorkRequestClosed, Failed, Declined, Withdrawn, Retried | ParksAnAlarmWhenTheRequestOfAWithdrawnAssetWasClosed, ...EndedWithoutAWorkOrder, ...DeclinedRequestOfAWithdrawnAssetWasWithdrawn, LeavesASignalThatCanJoinARetriedRequest |
| OpenWorkRequest | MNT-009 | AssetForTagWithdrawn, WorkRequestFailed, Declined, Withdrawn, Retried | LeavesASignalWhoseTagLostItsAsset, OpensANewRequestAfterTheRequestFailed, ...WasDeclined, ...WasWithdrawn, LeavesASignalThatCanJoinARetriedRequest; MNT-009 description states "mapped" and "open" |
| JoinOpenWorkRequest | MNT-006 | WorkRequestWithdrawn (new gap: MNT-006 names it, no test gave it) | LeavesASignalAfterTheRequestWasWithdrawn |
| TakeInFinding | MNT-005 | (no event; a rule gap) | example row zone E gives priority 4 in SetsThePriorityFromTheZone; constant otherZone: 4 |

## Decided

- Decided: TakeInFinding / MNT-005: a severity zone other than A to D gives priority 4; the finding is still taken in and the planner sees the zone as sent; reverse by refusing the finding or by another constant.
- Decided: OtTags / F50: the decommissioned flag of a tag's asset is a MappedAssetStatus row joined by assetId on the tag list screen; reverse by moving it back onto Tags when the factory builds it.

## Deciders the change affects

RetryWorkRequest, WithdrawWorkRequest, DismissParkedSignal, ParkUnmappedSignal, OpenWorkRequest,
JoinOpenWorkRequest, TakeInFinding (one more outline row). OtTags is a query slice (views, no decider):
the factory now generates it, with its new view MappedAssetStatus.
