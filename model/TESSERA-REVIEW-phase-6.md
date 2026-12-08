# Tessera review, phase 6: the experience model for Strandvig (emf-zh56e.9)

Course run emf-zh56e, energy run-000001. The file `strandvig.tessera.yml` describes how people use the
Strandvig integration service: who they are, which screens they open, where each task starts, what a
screen hides in some states, and what the person sees after a task. It reads the Kairos model
`strandvig.kairos.yml` and changes nothing in it.

How it was made (tessera skill, propose mode):

1. `node dsl/tessera/tools/tessera-draft.mjs` derived the file from the model: 7 screens, 6 tasks,
   6 automations with no screen, 10 translations with no screen, and 15 open questions.
2. Cartographer proposed an answer to every question and to the levers the brief asked for. Each
   proposal is marked `by: proposed`, with `why` and `evidence`. Nothing uses a proposal until CJ
   accepts it.
3. The Tessera validator reports **0 errors and 63 warnings**. Every warning is `T7`: a proposal waits
   for review.

## What the model already decided (derived)

- Two actors have screens. The control engineer has Tags (with the tag detail beside the list), Tags to
  map, Assets (with the asset detail) and Parked signals. The maintenance planner has Signals (with the
  signal detail), Work requests (with the request detail) and Needs attention.
- Every task starts from a row of a list, because every id a person sends is picked from a view
  (a `lookup`): Map tag to asset from a tag row or an asset row, Remove the mapping from a tag row, Retry
  signal and Dismiss signal from a parked signal, Retry and Withdraw from a row of Needs attention. No
  person types an id, so no identity question came up.
- Every task is `pending`: the screen shows the change when the view catches up.
- Every refusal keeps the person on the task and shows the error's words.

## Proposals for CJ to review

Reply in one message, for example: `accept 1-14` or `accept 1, 2, 4-14; fix 3: link the IT asset
manager to the planner`. A number you do not mention stays proposed.

| # | question | proposal | why | alternative |
| --- | --- | --- | --- | --- |
| 1 | Persona: control engineer (Mette) | Expert, a few times a week and on the day the plant changes, **tablet on the plant floor**, beside the sensor or pump. Standard load budget. | She maps a tag when she moves a sensor or replaces a pump, so she checks it where the equipment is. | desktop in the plant's engineering office |
| 2 | Persona: maintenance planner (Jonas) | Trained, daily, **desktop in the maintenance office**, next to the ERP. **Dense** load budget. | He reads long tables of requests at his desk every morning. | standard budget, more fields on demand |
| 3 | Persona: IT asset manager (new) | Trained, weekly, desktop in the IT office. Checks which assets carry tags and finds tags still mapped to decommissioned assets. Does not map tags. **Linked to the control engineer actor** for now. | The model has no actor for this person (gap G1); the asset screens belong to the control engineer. | link to the planner actor |
| 4 | Tags screen has two lists | Tabs of one surface: Tags first, then the asset status list. | MappedAssetStatus exists only to flag a decommissioned asset on a tag row; Tessera cannot put that flag on the row (gap G3). | none |
| 5 | Where tasks launch, and how they open | Map tag to asset also launches from the rows of **Tags to map**, where new tags wait. Map, Remove the mapping, Dismiss signal and Withdraw open in a **drawer**, so the list stays in view. Retry and Retry signal stay one-click confirmations in place. | Short forms; the person compares with the list while filling them. | none |
| 6 | Certainty (optimistic updates) | **None optimistic**: all six tasks stay `pending`. | A rule can refuse every command, and two people can act on one row. | none |
| 7 | Recovery words | New words for 7 refusals: decommissioned asset ("Pick an asset that is in service"), different plants ("Pick an asset in the tag's plant"), already mapped ("Nothing changed"), work request not failed (twice: "someone retried or withdrew it, or the ERP answered"), signal not parked (twice: "someone retried or dismissed it already"). All stay on the task. | The default words say what happened, not what to do next. | none |
| 8 | Automations' to-do lists | **Not shown**, all six. | Each result already shows on a screen: parked signals, the occurrences count, the send count, Needs attention. | none |
| 9 | Guides | **No guides.** | Tags to map is the first-day checklist; its empty state says "Every tag has an asset". | none |
| 10 | Unique components | **None.** | Every view is a list, a detail or a status. | none |
| 11 | Load (three screens over budget) | Tags: the unit and the last-change fields show on demand (when the tag is opened). Signals: tag, problem, priority and outcome primary; the measured value, the analyst's words and the source id on demand; dense budget. Work requests: the ERP's reasons and closing words on demand; dense budget. | Each list answers the daily question; the detail answers the rest when opened. | none |
| 12 | Words and paths | Screens: Tags `/tags`, Tags to map `/tags/to-map`, Assets `/assets`, Parked signals `/parked-signals`, Signals `/signals`, Work requests `/work-requests`, Needs attention `/needs-attention`, each with an empty-state sentence. Task titles: Map tag to asset, Remove the mapping, Retry signal, Dismiss signal, Retry, Withdraw work request. | The glossary words: tag, asset, mapping, signal, parked signal, work request. | none |
| 13 | Show and hide (with examples) | Tags: Remove the mapping only on a mapped tag; the unmap reason, by and at only while the tag has no asset. Assets: no Map button on a decommissioned asset. Signals: measured value, unit and limit only for an alarm; zone, recommendation and analyst only for a finding; dismiss reason only for a dismissed signal. Work requests: decline reason only when declined, withdraw reason only when withdrawn, closing words only when closed. 11 examples test these conditions; the validator runs them and they pass. | The server refuses the hidden tasks anyway; the hidden fields are empty in those states. | none |
| 14 | Outcomes (where the person sees the result) | Map: Tags row `mapped: true`, row gone from Tags to map. Remove the mapping: Tags row `mapped: false`, row back on Tags to map. Retry signal and Dismiss signal: row gone from Parked signals. Retry: row gone from Needs attention, Work requests row `attempt: 1`, `waiting for the ERP`. Withdraw: row gone from Needs attention, Work requests row `withdrawn`. | A flow test can check each of these after the task. | none |

The words in the brief "words.intro / words.done" are not in the current Tessera spec. The `words` node
holds `title`, `empty`, `label` and `path`, and the task result is in `outcome`, so the proposals use
those keys.

## Modelling gaps (the Kairos model is unchanged)

- **G1. No actor for the IT asset manager.** The brief names this persona, but the model has only the
  control engineer and the planner. A persona must link to an actor, so proposal 3 links it to the
  control engineer, which also lets that person map tags. Suggested Kairos change: an actor
  `ItAssetManager` with read-only screens for Assets and the asset status of mapped tags. This is a
  permission decision: **CJ decides.**
- **G2. Screens shared by two roles in the mockups.** The mockups give S6 (assets) to the control
  engineer and the planner, S7 (signals) to both, and S9 (needs attention) to both. A Kairos screen has
  one actor, so the control engineer has no Signals screen and the planner has no Assets or Parked
  signals screen. Suggested Kairos change: a second query slice per screen for the other role. **CJ
  decides** whether each role needs the other's screens.
- **G3. The decommissioned flag on a tag row.** The tag list joins each Tags row to MappedAssetStatus by
  asset (decided in phase 5b for the factory). Tessera cannot show a field of another list on a row, so
  the flag shows on a second tab (proposal 4). Reverse by moving the flag back onto Tags once the
  factory builds a matched read on an optional field, as the phase 5b decision says.

## Tool findings (outside the model)

- The draft gives a view field named `why` (FailedWorkRequests.why) the salience note text instead of a
  tier: the field name collides with the node's own `why` key. Filed as bead emf-t1iwb.
- Tags to map lists no task in its `tasks`, although proposal 5 launches Map tag to asset from its rows;
  the load count of that screen therefore leaves the row action out. Small; it does not change any
  budget result.

## Validation

```
node dsl/kairos/tools/validate.mjs workspaces/energy-examples/run-000001/model/strandvig.kairos.yml    -> exit 0 (0 errors, 0 warnings, 3 info)
node dsl/tessera/tools/validate.mjs workspaces/energy-examples/run-000001/model/strandvig.tessera.yml -> exit 0 (0 errors, 63 warnings, all T7)
```

Deriving again keeps every proposal (tested: the draft reports 15 proposed, 0 open).

## After the role change (2026-11-27)

CJ accepted all 14 groups (card emf-zh56e.18). Every proposal of the table above is now `by: asked`.
Question 3 was changed as CJ chose: the IT asset manager persona (`AssetManager`) links to its own
actor `AssetManager`, with the rights of the roles card (emf-zh56e.19). The modelling gaps G1 and G2
are closed in the Kairos model (`review/FIXES-roles.md`); G3 stays.

The model then changed (roles, one screen slice per role, the alarm's return to normal), and the
file was derived again (tessera skill, propose mode): 16 questions answered, 4 proposed, 0 open. The
validator reports **0 errors and 26 warnings**, all `T7`. The new proposals:

| # | where | proposal | why |
| --- | --- | --- | --- |
| 15 | question AssetManagerTagList.lists | tabs of one surface: Tags, then the asset status list, then the mapping changes | the same tabs as the control engineer's Tags screen, plus the history the asset manager reads |
| 16 | question NeedsAttention.lists | tabs: Failed work requests first, then Parked signals | failed requests are the planner's main job here; parked signals wait for a retry once mapped |
| 17 | question AssetManagerTagList.load, with the salience of its list, mapping changes and detail | unit and description on-demand; on the history tab tag, change and time primary, who secondary, why on-demand; the last change on the detail on-demand | as the accepted Tags screen |
| 18 | question EngineerSignalList.load, with the salience of its list and detail | tag, problem, priority and outcome primary; detail-only fields and the return to normal on-demand | as the accepted planner Signals screen |
| 19 | TagList detail salience | as accepted, plus the three fields of the asset manager's removal on-demand | the node gets new fields, so it is proposed again |
| 20 | SignalList detail salience | as accepted, plus `returnedToNormalAt` and `returnedToNormalValue` on-demand | the node gets new fields, so it is proposed again |
| 21 | WorkRequestList detail salience | as accepted, plus `returnedToNormalAt` and `lastJoinedAt` secondary (in view) | the planner sees at once that an alarm went quiet and whether it came back |
| 22 | words of the copies | AssetManagerTagList, AssetManagerTagsToMap, PlannerAssetList, AssetManagerAssetList, EngineerSignalList, EngineerNeedsAttention keep the title, empty text and path of the screen they copy (`/tags`, `/tags/to-map`, `/assets`, `/signals`, `/needs-attention`) | each role has its own menu; a path is unique per actor |
| 23 | task UnmapTagOfDecommissionedAsset | title "Remove the mapping"; one row action on the asset manager's tag row that binds the tag and its asset, in a drawer, offered while the tag is mapped; refusal words "This tag is no longer linked to that asset: someone removed or moved the link already" and "The ERP has not taken this asset out of service. Ask the control engineer to change this mapping."; outcome: tag row `mapped: false`, a history row `mapping removed: asset out of service`, the tag back on Tags to map | as Remove the mapping (accepted) |
| 24 | task RetryParkedSignalAsPlanner | title "Retry signal"; one click from the parked tab of Needs attention; the refusal words of the engineer's retry; outcome: the row leaves the planner's parked list | as Retry signal (accepted) |

Not proposed (the default holds until CJ asks): show and hide on the copies of Tags, Signals and
Assets. The accepted show rules of the originals (for example measured value only for an alarm) are
not copied yet; every widget of a copy shows.

Tool findings (outside the model):

- The draft makes two launch entries for one row when a command picks two fields from the same view
  (UnmapTagOfDecommissionedAsset: tagId and assetId from TagsForAssetManager), and lists the task
  twice in the surface's `tasks`, so the load counts two row commands. Proposal 23 replaces the two
  entries by one. Filed as emf-gmcd0.
- A view field named `why` still collides with the salience note (emf-t1iwb); the new history view
  calls the column `reason`.

```
node dsl/kairos/tools/validate.mjs workspaces/energy-examples/run-000001/model/strandvig.kairos.yml    -> exit 0 (0 errors, 0 warnings, 3 info)
node dsl/tessera/tools/validate.mjs workspaces/energy-examples/run-000001/model/strandvig.tessera.yml -> exit 0 (0 errors, 26 warnings, all T7)
```

## CJ accepted the 26 proposals (2026-11-27)

CJ accepted all 26 proposals of proposals 15 to 24 in chat ("ok accept all 26", card emf-zh56e.23).
Every one of them is now `by: asked`, and its `why` starts with
`CJ 2026-11-27: accepted the proposal (card emf-zh56e.23).` The file was derived again (tessera
skill §4, accept). The draft reports 20 questions answered and 0 open. The Kairos model did not change.

The load figures now count the accepted salience, so five screens are within their budget. The
asset manager's Tags screen (`AssetManagerTagList`) is still over the standard budget (primary 6 > 4,
visible 13 > 9). Part of that is the duplicated row command of the draft (emf-gmcd0, see above). The
over-budget note is not a validator finding.

```
node dsl/kairos/tools/validate.mjs workspaces/energy-examples/run-000001/model/strandvig.kairos.yml    -> exit 0 (0 errors, 0 warnings, 3 info)
node dsl/tessera/tools/validate.mjs workspaces/energy-examples/run-000001/model/strandvig.tessera.yml -> exit 0 (0 errors, 0 warnings; no T7 left)
```

## Rich screens (emf-hi25p, 2026-11-27)

Epic emf-bmh2k: a realistic IT/OT maintenance app shows a map of plants and assets, the asset tree, an
asset timeline, KPI tiles and tag trends. The model got the views for it (commit 33567c4d,
`review/FIXES-rich-ui.md`): PlantOverview, AssetTimeline, AssetMappingChanges, TagTrends, MaintenanceKpis.
The Tessera catalog got six rich components (PR #959: Map, Tree, Timeline, KpiTile, TrendChart, Sparkline;
check T15; ADR-0142). The question "unique components" (proposal 10, accepted as "none") is asked again,
now with rich components allowed.

How it was made (tessera skill §1, §2, §4, §7, propose mode): merge of main, `tessera-draft` derived the
five new screens (the draft itself proposed a Map on the three PlantMap regions), then Cartographer
proposed the rest. Every new node is `by: proposed`, with `why`, `evidence` and a `rule:`. Nothing uses a
proposal until CJ accepts it. The Kairos model did not change.

CJ's answers on the rich components ADR card (2026-11-27) are applied: the components stay generic (the
Map and the Tree read plain fields: coordinates, a path string, a label); every Timeline and TrendChart
names its **sort field** explicitly as `rich.sort` (the validator does not check that key yet, emf-zmtuj);
the name conventions stay proposals.

### Per role

| role | Plant overview | Asset page |
| --- | --- | --- |
| Maintenance planner | PlantMap, titled **Plant overview**, the planner's new home: Map of the plants, Tree of the functional locations, plant detail with a zoomed Map; KpiPanel (**Maintenance KPIs**) next in the menu, with KpiTiles | AssetTimelineList (**Asset timeline**): two Timelines (work requests, signals); AssetMappingChangeList (**Mapping changes**): a Timeline; TagTrendList (**Tag trends**): a TrendChart of the picked tag |
| Control engineer | none: the model gives these views to the planner only (gap G6) | none (gap G6) |
| IT asset manager | none (gap G6) | none (gap G6) |

### Proposals for CJ to review

Reply in one message, for example `accept 25-37` or `accept 25-30, 32-37; fix 31: no map in the detail`.

| # | where | proposal | why | alternative |
| --- | --- | --- | --- | --- |
| 25 | question `unique` (components) | no unique component; the rich catalog components instead: Map, Tree, Timeline, KpiTile, TrendChart | the model now has places, a hierarchy, history and numbers over time, and the catalog has a component for each | none |
| 26 | planner navigation | home is **Plant overview**; menu: Plant overview, KPIs, Asset timeline, Trends, Mapping changes, then Assets, Signals, Work requests, Needs attention | the epic makes the plant overview the planner's start | none |
| 27 | PlantMap words | title and label "Plant overview", path `/plant-overview`, empty "No plants yet: the ERP has not published any" | the glossary term | none |
| 28 | question PlantMap.lists | one surface, not tabs: the map is the main region, the asset tree beside it, the plant detail beside the map when a pin is picked | read at a glance, side by side on the desktop | tabs (the default) |
| 29 | PlantMap list: **Map** | Plants: latitude, longitude, label plantName; no status | each plant has coordinates; Plants holds no alarm status (gap G4) | none |
| 30 | PlantMap asset tree: **Tree** | AssetTree: path functionalLocation (KV2-FJV-P03), label assetName | the functional location code is the hierarchy; parentFunctionalLocation is a string, so it cannot be the `parent` slot | a Map of the asset pins (the draft's proposal) |
| 31 | PlantMap detail: **Map** | PlantDetail: the picked plant zoomed in, label plantName | the draft's proposal, with the plant name on the pin | no rich component (`component: null`) |
| 32 | KpiPanel: **KpiTile**, words | tiles openWorkRequests and closedWorkRequests (no targets in the model); title "Maintenance KPIs", label "KPIs", path `/kpis` | the one row of counts over all plants | none |
| 33 | AssetTimelineList: two **Timelines**, words, lists | work requests: time and sort openedAt, title; signals: time and sort triagedAt, title outcome; side by side, not tabs; title "Asset timeline", path `/asset-timeline` | the asset's story in time; one merged timeline cannot be said yet (gap G7) | none |
| 34 | AssetTimelineList load (question and two saliences) | work requests: title and opening time primary; tag, problem, priority, work order, closing time secondary; the asset number and the other step times and texts on-demand. Signals: outcome and time primary; tag, problem, return to normal secondary; alarm text and raised time on-demand | the page shows one asset; after acceptance the load is primary 4, visible 13 (dense budget 5 and 15) | none |
| 35 | AssetMappingChangeList: **Timeline**, load, words | time and sort changedAt, title change; tag, change, time primary, asset number and who secondary, reason on-demand; title "Mapping changes", path `/asset-timeline/mapping-changes` | as the accepted history tab of the asset manager; after acceptance primary 3, visible 5 | none |
| 36 | TagTrendList: **TrendChart**, lists | TagValues: time and sort sampledAt, value value, no limit lines; one surface: tag list, the trend of the picked tag under it, the detail beside it | 15-minute samples read as a 24 h line; the limits sit on TagSeries (gap G5) | a Sparkline on the asset page |
| 37 | TagTrendList words | title "Tag trends", label "Trends", path `/tag-trends`, empty "No tag values yet: the historian has not sent any" | the glossary words Trend and Tag value | none |

The load figures in the file still show AssetTimelineList and AssetMappingChangeList over budget: the
draft counts only accepted salience. They fall within the dense budget once CJ accepts 34 and 35.

### Modelling gaps (the Kairos model is unchanged; bead emf-fzhva)

- **G4. No alarm status for the map pins.** A Map colours pins from its `status` slot, a field of the
  region's view. Plants and AssetTree (SignalMapping) hold no status; the model says the screen colours
  them from the open rows of WorkRequestKpiRows (Maintenance), a join Tessera cannot say. Suggested Kairos
  change: carry the asset's latitude and longitude on WorkRequestOpened (as plantCode and areaLocation are
  carried) into WorkRequestKpiRows; then a Map on WorkRequestKpiRows with `status: priority`, filtered to
  `open`, shows the open work per asset.
- **G5. No alarm limits on the trend points.** A TrendChart takes `limits` from the region's view. The
  limits are on TagSeries, not on TagValues. Suggested Kairos change: copy hiLimit, hiHiLimit, loLimit and
  loLoLimit from TagSeriesStarted onto TagValueReceived in TakeInTagValue, and into TagValues.
- **G6. Only the planner has these screens.** The bead asks for a plant overview for the OT engineer and
  the planner. The model decided "the planner's screens only" (reverse by a copy of a slice per role).
  Suggested Kairos change: copies of PlantOverview, TagTrends and AssetTimeline for the control engineer.
  This is a permission choice: **CJ decides.**
- **G8. One time per row on the work request timeline.** AssetWorkRequestSteps has one row per request
  with a time per step, so the Timeline shows the opening; the other steps open with the entry. Decided in
  the model; reverse by one row per step.

### Tessera language gap (bead emf-2tgiv)

- **G7. One page from several screens, and a list page for one picked row.** The plant overview is
  PlantMap plus KpiPanel; the asset page is AssetTimelineList plus AssetMappingChangeList plus TagTrendList,
  merged into one timeline and opened from an asset row. Kairos keeps them apart because a view reads one
  context (K8). Tessera has one surface per screen, no merged timeline of several views, and `opensFrom`
  only for a detail screen (one single view). Until then the proposals put the screens next to each other
  in the planner's menu.

```
node dsl/kairos/tools/validate.mjs workspaces/energy-examples/run-000001/model/strandvig.kairos.yml    -> exit 0 (0 errors, 0 warnings, 4 info)
node dsl/tessera/tools/validate.mjs workspaces/energy-examples/run-000001/model/strandvig.tessera.yml -> exit 0 (0 errors, 23 warnings, all T7; T15 passes)
```
