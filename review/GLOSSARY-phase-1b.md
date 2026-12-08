# Phase 1b: names against the glossary (emf-zh56e.24)

Cartographer, `kairos-review` skill (§1 intention, §2 sweep and validator, §2.1 target check, §4.5 names
read through, §6 report), against the new glossary sidecar `../model/strandvig.glossary.yml` (56 terms,
written with the `kairos-author` skill §1 from `../brief/` and the model's descriptions). The review
edits nothing: every name below is a **proposal**. CJ decides the naming on the naming card (emf-eztjs,
"how the factory names the schemas of views", where every view row type is `<View>Row` today; the
view `WorkRequestRows` would become `WorkRequestRowsRow`). A rename of an event, a context or a published
event is hard to reverse once the app stores data, so none is applied here.

```text
Model: workspaces/energy-examples/run-000001/model/strandvig.kairos.yml (to-be, prototype; from the intention sidecar)
Validator: 0 errors, 0 warnings, 3 info; checked: 41 slices, 199 tests, 25 events, 31 views
Findings: 9 (2 concern, 2 question, 5 nit)
Target checks: factory: 0 refusals, 161 advice (F57, unchanged)
```

## Information completeness

```text
Script: node dsl/kairos/tools/sweep.mjs model/strandvig.kairos.yml --reset --state <scratch>/review.sweep.json -> exit 0
  Sweep 1: 0 defects, 0 new, 0 to work
  Sweeps: 1 (budgets: 5, 2, 10)
  Information completeness: complete
  The script sees only validator findings; the judgement checks follow.
Story: ../brief/01-problem-statement.md, 02-domain-expert-interview.md ("Words" table), 03-constraints.md, 04-mockups.md
Judgement checks: §4.5 names, read against the glossary: assessed (every context, event, command,
  publication, view, field, screen, error and slice name; a script split each name into words and
  matched the avoid-lists, then each hit was read by hand).
  The other §3.1 and §4 checks: not run again in this phase; the model did not change since
  review/FIXES-roles.md, whose sweep said complete.
Information completeness: 9 gaps flagged
- Open question: contexts.SignalMapping / §4.5 names / 0: "signal" means an alarm or a finding; the context holds tags and mappings
- Open question: role-suffixed copies / §4.5 names / 0: one business thing has a name per role (ForAssetManager, ForPlanner, ForEngineer, AsPlanner, ByPlanner)
- Open question: EngineerSignals and 5 more / §4.5 names / 0: "Engineer" alone; the glossary term is control engineer
- Open question: WorkRequests.WorkRequestRows / §4.5 names / 0: "Rows" names a table, not a business thing
- Open question: TagMappingRemoved, AssetForTagWithdrawn / §4.5 names / 0: two words for unmap, and "withdraw" used for two things
- Open question: TagDetail.outOfService* / §4.5 names / 0: avoid-word "out of service"; the term is decommissioned
- Open question: OtTagKnown, ItAssetKnown and 7 more / §4.5 names / 0: "OT tag" and "IT asset" are avoid-words; "ItAsset" reads as the pronoun "it"
- Open question: generic fields change, why, since, outcome, unit, returnedAt / §4.5 names / 0: generic or second names for glossary terms
- Open question: RetryRequest, WithdrawRequest, RequestOpener / §4.5 names / 0: "request" alone; the term is work request
```

Decided: none (a name is a choice CJ keeps for himself on card emf-eztjs, so no product detail was decided).

## Findings, in timeline order

```text
[concern] contexts.SignalMapping
  Ask: In this business a signal is an alarm or a vibration finding. The part of the service that
       keeps tags, assets and the mappings never sees an alarm. Should it be called tag mapping?
  Why: Glossary "Signal" (Maintenance) and "Mapping"; the context name uses "signal" for a tag.
       The brief's problem statement says "every signal in the plant has a tag name", which is the
       same mix-up.
  Propose: rename the context to TagMapping. It touches the bindings sidecar, the Tessera file,
       the app namespaces and the rule prefix SIG- (rule ids stay; spec §11).

[concern] role-suffixed copies (chapter Tags and assets, Signals from OT, Work requests)
  Ask: The tag list, the asset list, the signal list and the needs attention list are each one
       list in the business. Is a second name per role what the team wants to say?
  Why: views TagsForAssetManager, MappedAssetStatusForAssetManager, TagDetailForAssetManager,
       TagsWithoutAssetForAssetManager, AssetsForPlanner, AssetDetailForPlanner,
       AssetsForAssetManager, AssetDetailForAssetManager, SignalsForEngineer,
       SignalDetailForEngineer, ParkedSignalsForPlanner, FailedWorkRequestsForEngineer; screens
       AssetManagerTagList, AssetManagerTagsToMap, PlannerAssetList, AssetManagerAssetList,
       EngineerSignalList, PlannerRetrySignal, EngineerNeedsAttention; slices AssetManagerTags,
       AssetManagerTagsToMap, PlannerAssets, AssetManagerAssets, EngineerSignals,
       EngineerNeedsAttention, RetryParkedSignalAsPlanner; command RetryParkedSignalAsPlanner;
       event SignalRetriedByPlanner (two events for one fact; the person is already in retriedBy).
       The cause is a language gap, not a naming choice: a command has one role and slices do not
       share views (review/FIXES-roles.md; bead "Kairos: a command that two roles may send", emf-oe5w8).
  Propose: keep the copies until emf-oe5w8 lands; then fold each into the one glossary name
       (Tags, Assets, Signals, NeedsAttention, RetryParkedSignal, event SignalRetried with retriedBy).

[nit] EngineerSignals, EngineerSignalList, SignalsForEngineer, SignalDetailForEngineer,
      EngineerNeedsAttention, FailedWorkRequestsForEngineer
  Ask: Is "engineer" always the control engineer here?
  Why: Glossary "Control engineer" avoids "engineer (alone)"; the integration lead is an engineer too.
  Propose: ControlEngineer in place of Engineer, if the finding above does not remove the names.

[question] slices.WorkRequests.views[WorkRequestRows]
  Ask: The planner calls this list "work requests". Is "rows" a word anyone in maintenance uses?
  Why: "Rows" names the table shape; the other lists are named after what they hold (Tags,
       Assets, Signals). The detail view beside it is WorkRequestDetail.
  Propose: view WorkRequests (the slice could follow the pattern of MaintenanceSignals as
       MaintenanceWorkRequests). It appears 22 times in strandvig.tessera.yml and in the app.

[question] slices.PublishTagUnmapped.publication (TagMappingRemoved), events.AssetForTagWithdrawn,
           slices.NoteTagUnmapped.command (WithdrawAssetForTag)
  Ask: A control engineer unmaps a tag. Maintenance hears that the tag is "no longer mapped", and
       its own fact says the asset was "withdrawn". Does a planner ever say a mapping is withdrawn?
  Why: Glossary "Unmap" avoids "remove mapping"; "Withdraw" is the planner ending a work request
       (one word for two things). The mapping pair already mirrors: event TagMappedToAsset,
       published TagMapped, Maintenance's AssetForTagNoted.
  Propose: published event TagUnmappedFromAsset; Maintenance event TagUnmappingNoted with command
       NoteTagUnmapping. These rename stored and published facts (version bump of the message).

[nit] slices.OtTags.views[TagDetail].fields.outOfServiceUnmapReason (and outOfServiceUnmappedBy,
      outOfServiceUnmappedAt; the same three on TagDetailForAssetManager)
  Ask: The ERP says decommissioned; the fact is TagUnmappedFromDecommissionedAsset. Should the
       screen say the same word?
  Why: Glossary "Decommissioned" avoids "out of service" in a name.
  Propose: decommissionUnmapReason, decommissionUnmappedBy, decommissionUnmappedAt.

[nit] events.OtTagKnown, events.ItAssetKnown, events.ItAssetDecommissioned, slices TakeInOtTag,
      TakeInItAsset, OtTags, ItAssets, commands RecordOtTag, RecordItAsset
  Ask: A tag is always an OT thing and an asset always an IT thing. Do the prefixes say anything?
  Why: Glossary "Tag" avoids "OT tag", "Asset" avoids "IT asset"; "ItAsset" reads as "it asset".
  Propose: TagKnown, AssetKnown, AssetDecommissioningNoted (AssetDecommissioned is the ERP's
       published name), TakeInTag, TakeInAsset, RecordTag, RecordAsset; slices Tags and Assets
       only if the view names are free (else EngineerTags style per the role finding).

[nit] generic or second names for glossary terms (fields)
  Why and Propose, one per line:
    TagMappingChanges.change ("What changed") -> changeKind (mapped, unmapped, unmapped for decommissioning); glossary "Mapping change"
    FailedWorkRequests.why, FailedWorkRequestsForEngineer.why -> attentionReason; glossary "Needs attention"
    FailedWorkRequests.since, FailedWorkRequestsForEngineer.since -> needsAttentionSince
    Signals.outcome, SignalDetail.outcome and the engineer copies -> triageOutcome; glossary "Triage"
    AlarmReceived.unit, AlarmReturnToNormalReceived.unit (and their views) -> engineeringUnit; the same thing as OtTagKnown.engineeringUnit (Scada's own AlarmRaised.unit stays)
    AlarmReturnToNormalReceived.returnedAt -> returnedToNormalAt, the name the views already use
  Ask: Can a planner read each field name on its own and know what it holds?

[nit] slices.RetryWorkRequest.screen (RetryRequest), slices.WithdrawWorkRequest.screen
      (WithdrawRequest), slices.OpenWorkRequest.processor (RequestOpener)
  Ask: Is there any request here other than a work request?
  Why: Glossary "Work request" avoids "request (alone)".
  Propose: screens RetryWorkRequest and WithdrawWorkRequest (a screen may share its command's
       name, as UnmapTag does); processor WorkRequestOpener.
```

## Kept on purpose (hits of the avoid-lists that are right)

- `otEventId`: the SCADA's own name for its alarm id ("event id"); the glossary's "event" warning is
  for our names of a signal.
- Foreign names (`Erp.WorkOrderRequestDeclined`, `Scada.AlarmRaised.condition`, `.unit`,
  `ConditionMonitoring.FindingReported.diagnosisCode`): other systems publish them; the model copies
  them as they are.
- `tagId`, `assetId`: the service's own ids, defined as different from tag name and asset number.
- `CloseWorkRequest`, `WorkRequestClosed`: the ERP closed the work order; that is the glossary's "Closed".
- Processor names ending in `Listener` or `Watch`: lane names for the processors, not business terms.

## Not reviewed

The other §4 checks (refusals, view lifecycle, tests, start values): the model did not change since
review/FIXES-roles.md. Screens and labels in depth (the Tessera file). Generated code.
The validator does not read the glossary yet (dsl/kairos/rules.md, "Not yet: ... reads the glossary
sidecar; later"); a new bead proposes the rule.
