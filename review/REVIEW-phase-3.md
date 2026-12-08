# Phase 3 review: the Strandvig IT/OT model (emf-zh56e.3)

Cartographer, kairos-review skill (§1, §2, §2.1, §3, §3.1, §4, §6). The review edits nothing; the
author applies the findings in Phase 4 with kairos-author. This file is the course-run copy of the
report; the same report is in the bead notes.

```text
Model: workspaces/energy-examples/run-000001/model/strandvig.kairos.yml (to-be, prototype; from the intention sidecar)
Validator: 0 errors, 0 warnings, 3 info; checked: 31 slices, 114 tests, 21 events, 17 views; rules: 112 run, 4 skipped (target prototype)
Findings: 14 (4 question, 5 concern, 5 nit)
Target checks: factory: 2 refusals (0 same meaning, other form; 2 target gap: F50 OtTags, same field), 126 advice (F57)
```

## Information completeness

```text
Script: node dsl/kairos/tools/sweep.mjs strandvig.kairos.yml --state <scratch>/review.sweep.json -> exit 0
  Sweeps: 1 (budgets: 5, 2, 10)
  Information completeness: complete
  The script sees only validator findings; the judgement checks follow.
Story: brief/ (01 to 04)
Judgement checks (§3.1):
  Assessed: N16, N12, N20, N3, N4, N10, N15, N18, N19
  Partly assessed: none
  Not assessed: none
Decided:
- Decided: ItAssets / N3: the asset list stays a control engineer screen; planners see the asset number and functional location on every work request; reverse by adding a planner query slice over the asset events.
- Decided: MapTagToAsset / N20: a tag is never mapped to an asset of another plant (new rule SIG-009, error TagAndAssetInDifferentPlants); reverse by retiring SIG-009.
- Decided: OtTags.Tags / N12: the tag list shows the asset name next to the asset number; reverse by removing the field.
- Decided: TakeInAssetDecommissioning / N10: Maintenance keeps the asset of a tag whose asset was decommissioned; the ERP declines the request and the planner sees it in Needs attention, while the tag list flags the tag; reverse by publishing the decommissioning to Maintenance and parking such signals.
- Decided: MaintenanceSignals.Signals / N12: the signal list shows the asset number of the request the signal opened; reverse by removing the field.
- Decided: ParkedSignalList / N10: a control engineer can dismiss a parked signal with a reason (spare or removed tag), so the list does not grow forever (new slice DismissParkedSignal, event SignalDismissed, rule MNT-017); reverse by removing the slice.
- Decided: SendWorkRequestAThirdTime, FailUnansweredWorkRequest / §4.1 timing: each gets a test that shows its wake-up one hour after the send; reverse by removing the tests.
- Decided: NoteWorkOrderDeclined / §4.4 branch: a decline that comes after the request failed is recorded, so the planner sees the ERP's reason instead of "no answer"; reverse by ignoring it.
- Decided: RetryWorkRequest / N15: a retry sends the asset Maintenance noted last for the tag, and is refused when the tag has no asset now (rule MNT-018, error TagHasNoAsset); reverse by sending the first asset again.
- Decided: NoteWorkOrderCreated / N10: a WorkOrderCreated that arrives after the ERP closed the request (out of order between queues) records nothing; the detail view shows the work order number from the closing; reverse by linking it anyway.
- Decided: UnmapTag, RetryWorkRequest, WithdrawWorkRequest / §4.1 error without rule: the unknown-thing errors cite a rule of their slice (SIG-010 for UnmapTag; MNT-014 and MNT-015); reverse by removing the rule reference.
- Decided: PublishTagUnmapped, NoteTagUnmapped / §4.5 names: the slice names stay as they are although the message is TagMappingRemoved; reverse by renaming the slices before the first build.
Information completeness: 2 gaps flagged
- Open question: TakeInAlarm / N20 / 0: does every SCADA alarm become a work request, or only some (by priority, alarm class or tag)? Meanwhile every alarm does. The customer's maintenance lead must say.
- Open question: contexts.Erp / N20 / 0: does the customer's ERP (SAP PM or Maximo) publish WorkOrderCreated, WorkOrderRequestDeclined and WorkOrderClosed, and does it treat a second WorkOrderRequested with the same workRequestId as the same request? Meanwhile the model assumes an ERP-side adapter that does both. CJ or the customer's ERP team must say.
```

## Picture map (N3)

| screen | slice | note |
| --- | --- | --- |
| S1 Tag list | OtTags (Tags) | asset name added (decided) |
| S2 Tag detail | OtTags (TagDetail) | |
| S3 Tags to map | TagsWaitingForAnAsset | |
| S4 Map tag | MapTagToAsset | |
| S5 Unmap tag | UnmapTag | |
| S6 Asset list and detail | ItAssets | control engineer only (decided) |
| S7 Signals | MaintenanceSignals | |
| S8 Work requests | WorkRequests | |
| S9 Needs attention | ParkedSignalList, RetryParkedSignal, NeedsAttention, RetryWorkRequest, WithdrawWorkRequest | split by role |

## Findings, in timeline order

```text
[nit] slices.OtTags.views[Tags].fields
  Decided: The tag list shows the asset's name next to its number; engineers know "DH pump 3 motor", not 10023417.
  Why: Tags holds assetNumber only; TagMappedToAsset carries assetName.
  Propose: assetName { from: TagMappedToAsset.assetName, optional } on Tags; extend the two row tests.

[question] slices.ItAssets.screen
  Decided: The asset list stays with the control engineers; a planner sees the asset on each work request.
  Why: brief S6 names both roles; the slice's screen has one actor (ControlEngineer).
  Propose: nothing now; a planner query slice over ItAssetKnown later if planners ask.

[concern] slices.MapTagToAsset.rules
  Decided: A tag of Søholm (KV2) is never linked to equipment of Strandvig (KV1).
  Why: OtTagKnown and ItAssetKnown both carry plantCode, and no rule compares them.
  Propose: SIG-009, error TagAndAssetInDifferentPlants, a refusal test (KV1.P01.FT110 to asset 10023417), plantCode on TagMappedToAsset copied from both.

[concern] events.ItAssetDecommissioned
  Decided: An alarm on a tag whose asset went out of service still opens a work request; the ERP declines it and the planner sees why.
  Why: the decommissioning stays in SignalMapping; Maintenance's AssetForTagNoted does not change.
  Propose: nothing now; a delta publication of the decommissioning and a park rule later.

[question] slices.TakeInAlarm
  Ask: Does every alarm from the control room become a work request, or only some: priority 1 and 2, equipment alarms but not process alarms, some tags?
  Why: TakeInAlarm records every AlarmRaised and triage opens a request for each mapped tag; the brief does not say which alarms maintenance wants.
  Propose: once answered, a rule on OpenWorkRequest (an ignore guard and a test) or a filter list kept by people.

[nit] slices.MaintenanceSignals.views[Signals].fields
  Decided: The signal list shows the asset number once the signal opened a work request.
  Why: planners think in assets; the list shows only the tag.
  Propose: assetNumber { from: WorkRequestOpened.assetNumber, optional } on Signals; extend the row test.

[concern] slices.ParkedSignalList.views[ParkedSignals]
  Decided: A control engineer can dismiss a parked signal and say why (a spare tag, a removed sensor).
  Why: a parked signal leaves the list only by a retry (SignalRetried remove); a tag that will never be mapped keeps its signals there forever.
  Propose: command slice DismissParkedSignal, event SignalDismissed (signalId, tagName, reason, dismissedBy, dismissedAt), read as remove; rule MNT-017; Signals outcome "dismissed".

[nit] slices.SendWorkRequestAThirdTime.tests, slices.FailUnansweredWorkRequest.tests
  Decided: each step has a test that shows when it wakes: one hour after its send.
  Why: only SendWorkRequestAgain shows answerDueAt; the other two triggers are not stated by a test.
  Propose: a view-form test per slice with sentAgainAt / sentThirdTimeAt and answerDueAt.

[question] slices.NoteWorkOrderDeclined
  Decided: A decline that arrives after the request failed is recorded; the planner sees the ERP's reason.
  Why: MNT-013's text says "only a request that waits for the ERP", which reads as ignoring it, and no test shows the case.
  Propose: reword MNT-013; a test LaterDeclineReplacesNoAnswer; FailedWorkRequests already re-creates the row on WorkRequestDeclined.

[concern] slices.RetryWorkRequest
  Decided: A retry sends the asset that the tag belongs to now, and is refused while the tag has no asset.
  Why: the ERP often declines because the asset is wrong; the engineer fixes the mapping, but WorkRequestRetried carries no asset, so WorkOrderRequested sends the old one again.
  Propose: WorkRequestRetried gets assetId, assetNumber, functionalLocation from AssetForTagNoted; WorkOrderRequested and the work request views take them with on; rule MNT-018, error TagHasNoAsset, tests.

[concern] slices.NoteWorkOrderCreated
  Decided: A work order created message that arrives after the closing of the same request records nothing; the work order number is shown from the closing.
  Why: the brief says messages may arrive out of order between queues; a late WorkOrderLinked would set the status back to "work order created".
  Propose: an ignore case and a test IgnoresAWorkOrderOfAClosedRequest; WorkRequestDetail.closedWorkOrderNumber from WorkRequestClosed.

[nit] slices.UnmapTag.errors.TagUnknown, slices.RetryWorkRequest.errors.WorkRequestUnknown, slices.WithdrawWorkRequest.errors.WorkRequestUnknown
  Decided: each unknown-thing error names a rule.
  Why: three errors have a description and no rule (§4.1).
  Propose: SIG-010 for UnmapTag; MNT-014 and MNT-015 for the work request errors; cite them in the tests.

[nit] slices.PublishTagUnmapped, slices.NoteTagUnmapped
  Decided: the slice names stay; only the message is TagMappingRemoved (an event TagUnmapped exists).
  Why: names differ from the message they carry.
  Propose: nothing.

[question] contexts.Erp
  Ask: Does the ERP tell us when it made, declined or closed a work order, as messages on the broker, and does it treat a second copy of the same request as one?
  Why: the three ERP messages and the "same workRequestId" promise carry the whole of flow B's error handling.
  Propose: once answered, keep the model as it is, or add a port for an ERP adapter (a later stack decision).
```

## Not reviewed

Other models, the Tessera file (none yet), generated code (none), screens in depth (emf-1g5.14), and
the binding file's exchange names (infrastructure; listed in the bead as a question for the
integration lead).
