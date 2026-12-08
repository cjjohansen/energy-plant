// Spike (emf-bmh2k.2): slice the Lovable app "plant-overview-studio" (tag lovable-raw, 591537e5) into a
// draft as-is Kairos model. Run from the repo root:
//   node lovable/slice/slice-from-surfaces.mjs <clone of plant-overview-studio>
// It reads `yaml` from dsl/kairos/tools/node_modules of the factory checkout: $FACTORY_DIR, else ./factory at the
// repo root (the checkout at factory.pin; run `npm install` in its dsl/kairos/tools once).
// It reads only the app: src/surfaces/surfaces.gen.json (screens, views, view fields, tasks) and
// src/api/sample/data.ts (example values). It never reads strandvig.kairos.yml.
//
// What is mechanical (from the app) and what is hand-written (the judgement a UI cannot give) is split:
//   - mechanical: screens, actors, views, view fields and types, routes, tasks, inputs, pickers, words,
//     legacy evidence, the value of each field that a create event carries by the same name.
//   - hand-written (tables below): the events (names are guesses from field names and timeline texts),
//     which events a view reads, field aliases, and the tests' symbolic ids.
// The hand tables are the measure of what an importer cannot do.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const factoryDir = resolve(process.env.FACTORY_DIR || join(here, "../../factory"));
const require = createRequire(join(factoryDir, "dsl/kairos/tools/package.json"));
const YAML = require("yaml");

const app = process.argv[2];
if (!app) { console.error("usage: slice-from-surfaces.mjs <clone of plant-overview-studio>"); process.exit(2); }
const cfg = JSON.parse(readFileSync(join(app, "src/surfaces/surfaces.gen.json"), "utf8"));
const { buildSample } = await import(pathToFileURL(join(app, "src/api/sample/data.ts")).href);
const sample = buildSample();

const SRC = "the Lovable prototype plant-overview-studio (private repo)";
const ctxOfRoute = (r) => ({ "signal-mapping": "SignalMapping", maintenance: "Maintenance", measurements: "Measurements" })[r.split("/")[1]];
const personaSlug = { MaintenancePlanner: "planner", ControlEngineer: "engineer", AssetManager: "asset-manager" };

// ---------------------------------------------------------------- hand: events
// Every event is a guess: the UI shows rows, columns, timestamps and timeline labels, never a fact.
// `ev` = evidence: the view fields or texts the guess is read from.
const E = (context, tags, fields, description, ev) => ({ context, tags, description, fields, ev });
const events = {
  PlantKnown: E("SignalMapping", ["plantId"], { plantId: "uuid", plantCode: "string", plantName: "string", latitude: "decimal", longitude: "decimal", knownAt: "datetime" },
    "A plant became known to the service, with its place on the map. The UI shows no source; the empty text says the ERP publishes plants.", "PlantDetail.knownAt; empty text of PlantMap"),
  AssetRegistered: E("SignalMapping", ["assetId"], { assetId: "uuid", assetNumber: "string", assetName: "string", assetClass: "string", plantCode: "string", areaLocation: "string", functionalLocation: "string", parentFunctionalLocation: "string", latitude: "decimal", longitude: "decimal", registeredOn: "date" },
    "An ERP asset became known to the service. Guessed from AssetDetail.registeredOn and the empty text 'the ERP has not published any'.", "AssetDetail.registeredOn; AssetTree fields"),
  AssetDecommissioned: E("SignalMapping", ["assetId"], { assetId: "uuid", decommissionedOn: "date" },
    "The ERP took an asset out of service. Guessed from AssetDetail.decommissionedOn and the badge 'decommissioned'.", "AssetDetail.decommissionedOn; badge decommissioned"),
  TagConfigured: E("SignalMapping", ["tagId"], { tagId: "uuid", tagName: "string", tagDescription: "string", engineeringUnit: "string", plantCode: "string", configuredAt: "datetime" },
    "An OT tag became known to the service. Guessed from TagDetail.configuredAt and the empty text 'the historian has not published any'.", "TagDetail.configuredAt; empty text of TagList"),
  TagMappedToAsset: E("SignalMapping", ["changeId", "tagId", "assetId"], { changeId: { type: "uuid", source: "generated" }, tagId: "uuid", assetId: "uuid", note: { type: "string", optional: true }, mappedBy: { type: "string", source: "actor" }, mappedAt: { type: "datetime", source: "generated" } },
    "A control engineer mapped a tag to an asset. Guessed from the task MapTagToAsset, its reply changeId, and TagDetail.mappedBy, mappedAt, note.", "POST /signal-mapping/map-tag-to-asset; TagDetail.mappedBy"),
  TagUnmapped: E("SignalMapping", ["changeId", "tagId"], { changeId: { type: "uuid", source: "generated" }, tagId: "uuid", reason: "string", unmappedBy: { type: "string", source: "actor" }, unmappedAt: { type: "datetime", source: "generated" } },
    "A control engineer removed the mapping of a tag. Guessed from the task UnmapTag and TagDetail.unmapReason, unmappedBy, unmappedAt.", "POST /signal-mapping/unmap-tag; TagDetail.unmapReason"),
  TagOfDecommissionedAssetUnmapped: E("SignalMapping", ["changeId", "tagId", "assetId"], { changeId: { type: "uuid", source: "generated" }, tagId: "uuid", assetId: "uuid", reason: "string", unmappedBy: { type: "string", source: "actor" }, unmappedAt: { type: "datetime", source: "generated" } },
    "An asset manager removed the mapping of a tag whose asset is out of service. Guessed from the task UnmapTagOfDecommissionedAsset and TagDetail.outOfServiceUnmap*.", "POST /signal-mapping/unmap-tag-of-decommissioned-asset"),
  SignalTakenIn: E("Maintenance", ["signalId"], { signalId: "uuid", signalKind: "string", sourceRef: "string", tagName: "string", problemCode: "string", priority: "int", title: "string", observedAt: "datetime", receivedAt: "datetime",
      measuredValue: { type: "decimal", optional: true }, unit: { type: "string", optional: true }, limitValue: { type: "decimal", optional: true }, severityZone: { type: "string", optional: true }, recommendation: { type: "string", optional: true }, analyst: { type: "string", optional: true } },
    "An alarm or a finding reached the service. Guessed from SignalDetail (receivedAt, sourceRef, signalKind alarm or finding) and the empty text 'No alarms or findings taken in yet'.", "SignalDetail fields; empty text of SignalList"),
  SignalParked: E("Maintenance", ["signalId"], { signalId: "uuid", parkedAt: "datetime" },
    "A signal was parked because its tag has no asset. Guessed from ParkedSignals.parkedAt and the outcome text 'parked: tag has no asset'.", "ParkedSignals.parkedAt; empty text of ParkedSignals"),
  ParkedSignalRetried: E("Maintenance", ["signalId"], { signalId: "uuid" },
    "Someone asked the service to try a parked signal again. Guessed from the tasks RetryParkedSignal and RetryParkedSignalAsPlanner.", "POST /maintenance/retry-parked-signal; POST /maintenance/retry-parked-signal-as-planner"),
  ParkedSignalDismissed: E("Maintenance", ["signalId"], { signalId: "uuid", dismissReason: "string" },
    "A control engineer dismissed a parked signal. Guessed from the task DismissParkedSignal and SignalDetail.dismissReason.", "POST /maintenance/dismiss-parked-signal; SignalDetail.dismissReason"),
  WorkRequestOpened: E("Maintenance", ["workRequestId", "signalId"], { workRequestId: "uuid", signalId: "uuid", openedAt: "datetime" },
    "A signal opened a work request. Guessed from the outcome text 'opened a work request' and WorkRequestRows.openedAt.", "SignalDetail.openedWorkRequestId; WorkRequestRows.openedAt"),
  SignalJoinedWorkRequest: E("Maintenance", ["signalId", "workRequestId"], { signalId: "uuid", workRequestId: "uuid", lastJoinedAt: "datetime" },
    "A repeat signal joined an open work request. Guessed from the outcome text 'joined a work request', SignalDetail.joinedWorkRequestId and WorkRequestDetail.lastJoinedAt.", "SignalDetail.joinedWorkRequestId; WorkRequestRows.occurrences"),
  WorkOrderCreated: E("Maintenance", ["workRequestId"], { workRequestId: "uuid", workOrderNumber: "string", plannerGroup: "string", workOrderCreatedAt: "datetime" },
    "The ERP created a work order for a work request. Guessed from WorkRequestRows.workOrderNumber and the timeline step 'Work order created'.", "AssetWorkRequestSteps.workOrderCreatedAt"),
  WorkRequestSentAgain: E("Maintenance", ["workRequestId"], { workRequestId: "uuid", sentAgainAt: "datetime" },
    "The service sent a work request to the ERP again. Guessed from AssetWorkRequestSteps.sentAgainAt and sentThirdTimeAt.", "AssetWorkRequestSteps.sentAgainAt"),
  WorkRequestFailed: E("Maintenance", ["workRequestId"], { workRequestId: "uuid", failedAt: "datetime" },
    "The ERP did not answer a work request. Guessed from AssetWorkRequestSteps.failedAt, status 'failed' and the empty text 'the ERP answered every request'.", "AssetWorkRequestSteps.failedAt"),
  WorkRequestDeclined: E("Maintenance", ["workRequestId"], { workRequestId: "uuid", declineReason: "string", reasonCode: "string", declinedAt: "datetime" },
    "The ERP declined a work request. Guessed from WorkRequestDetail.declineReason and FailedWorkRequests.reasonCode.", "WorkRequestDetail.declineReason"),
  WorkRequestRetried: E("Maintenance", ["workRequestId"], { workRequestId: "uuid", retriedAt: { type: "datetime", source: "generated" } },
    "A maintenance planner sent a failed or declined work request again. Guessed from the task RetryWorkRequest and AssetWorkRequestSteps.retriedAt.", "POST /maintenance/retry-work-request"),
  WorkRequestWithdrawn: E("Maintenance", ["workRequestId"], { workRequestId: "uuid", withdrawReason: "string", withdrawnAt: { type: "datetime", source: "generated" } },
    "A maintenance planner withdrew a work request. Guessed from the task WithdrawWorkRequest and WorkRequestDetail.withdrawReason.", "POST /maintenance/withdraw-work-request"),
  WorkOrderClosed: E("Maintenance", ["workRequestId"], { workRequestId: "uuid", closedWorkOrderNumber: "string", closingText: "string", erpClosedAt: "datetime" },
    "The ERP closed the work order of a work request. Guessed from WorkRequestDetail.closingText, erpClosedAt and status 'closed'.", "WorkRequestDetail.erpClosedAt"),
  SignalReturnedToNormal: E("Maintenance", ["signalId"], { signalId: "uuid", returnedToNormalAt: "datetime", returnedToNormalValue: "decimal" },
    "The tag of an alarm went back to normal. Guessed from SignalDetail.returnedToNormalAt and returnedToNormalValue.", "SignalDetail.returnedToNormalAt"),
  TagSeriesConfigured: E("Measurements", ["seriesId"], { seriesId: "uuid", tagName: "string", tagDescription: "string", engineeringUnit: "string", plantCode: "string", configuredAt: "datetime",
      hiLimit: { type: "decimal", optional: true }, hiHiLimit: { type: "decimal", optional: true }, loLimit: { type: "decimal", optional: true }, loLoLimit: { type: "decimal", optional: true } },
    "A measurement series and its alarm limits became known. Guessed from TagSeriesDetail (configuredAt, limits).", "TagSeriesDetail fields"),
  TagValueSampled: E("Measurements", ["sampleId", "seriesId"], { sampleId: "uuid", seriesId: "uuid", tagName: "string", value: "decimal", engineeringUnit: "string", sampledAt: "datetime" },
    "The historian sent one value of a tag. Guessed from TagValues and the empty text 'the historian has not sent any'.", "TagValues fields; empty text of TagTrendList"),
};

// ---------------------------------------------------------------- hand: what each view reads
const tagReads = { TagConfigured: "create", TagMappedToAsset: "update", TagUnmapped: "update", TagOfDecommissionedAssetUnmapped: "update" };
const assetReads = { AssetRegistered: "create", AssetDecommissioned: "update" };
const signalReads = { SignalTakenIn: "create", SignalParked: "update", WorkRequestOpened: "update", SignalJoinedWorkRequest: "update", ParkedSignalDismissed: "update", SignalReturnedToNormal: "update" };
const wrReads = { WorkRequestOpened: "create", WorkOrderCreated: "update", WorkRequestSentAgain: "update", WorkRequestFailed: "update", WorkRequestDeclined: "update", WorkRequestRetried: "update", WorkRequestWithdrawn: "update", WorkOrderClosed: "update", SignalJoinedWorkRequest: "update" };
const changeReads = { TagMappedToAsset: "create", TagUnmapped: "create", TagOfDecommissionedAssetUnmapped: "create" };
const reads = {
  Tags: tagReads, TagsForAssetManager: tagReads, TagDetail: tagReads, TagDetailForAssetManager: tagReads,
  TagsWithoutAsset: { TagConfigured: "create", TagMappedToAsset: "remove" }, TagsWithoutAssetForAssetManager: { TagConfigured: "create", TagMappedToAsset: "remove" },
  MappedAssetStatus: assetReads, MappedAssetStatusForAssetManager: assetReads,
  TagMappingChanges: changeReads, MappingChangesOfAssets: changeReads,
  Assets: assetReads, AssetsForPlanner: assetReads, AssetsForAssetManager: assetReads, AssetTree: assetReads,
  AssetDetail: assetReads, AssetDetailForPlanner: assetReads, AssetDetailForAssetManager: assetReads,
  Plants: { PlantKnown: "create" }, PlantDetail: { PlantKnown: "create" },
  Signals: signalReads, SignalsForEngineer: signalReads, SignalDetail: signalReads, SignalDetailForEngineer: signalReads, AssetSignals: signalReads,
  ParkedSignals: { SignalParked: "create", ParkedSignalRetried: "remove", ParkedSignalDismissed: "remove" },
  ParkedSignalsForPlanner: { SignalParked: "create", ParkedSignalRetried: "remove", ParkedSignalDismissed: "remove" },
  WorkRequestRows: wrReads, WorkRequestDetail: wrReads, AssetWorkRequestSteps: wrReads, WorkRequestKpiRows: wrReads,
  FailedWorkRequests: { WorkRequestFailed: "create", WorkRequestDeclined: "create", WorkRequestRetried: "remove", WorkRequestWithdrawn: "remove" },
  FailedWorkRequestsForEngineer: { WorkRequestFailed: "create", WorkRequestDeclined: "create", WorkRequestRetried: "remove", WorkRequestWithdrawn: "remove" },
  TagSeries: { TagSeriesConfigured: "create", TagValueSampled: "update" }, TagSeriesDetail: { TagSeriesConfigured: "create", TagValueSampled: "update" },
  TagValues: { TagValueSampled: "create" },
  MaintenanceCounts: null, // global view: the service counts
};
// Field name on the view -> Event.field, where the names differ (hand).
const alias = {
  unmapReason: "TagUnmapped.reason", outOfServiceUnmapReason: "TagOfDecommissionedAssetUnmapped.reason",
  outOfServiceUnmappedBy: "TagOfDecommissionedAssetUnmapped.unmappedBy", outOfServiceUnmappedAt: "TagOfDecommissionedAssetUnmapped.unmappedAt",
  openedWorkRequestId: "WorkRequestOpened.workRequestId", joinedWorkRequestId: "SignalJoinedWorkRequest.workRequestId",
  latestValue: "TagValueSampled.value", latestSampledAt: "TagValueSampled.sampledAt",
};
// Several creates fill a field from fields of other names (hand).
const multiAlias = {
  changedBy: { TagMappedToAsset: "mappedBy", TagUnmapped: "unmappedBy", TagOfDecommissionedAssetUnmapped: "unmappedBy" },
  changedAt: { TagMappedToAsset: "mappedAt", TagUnmapped: "unmappedAt", TagOfDecommissionedAssetUnmapped: "unmappedAt" },
  reason: { TagMappedToAsset: "note", TagUnmapped: "reason", TagOfDecommissionedAssetUnmapped: "reason" },
};
// Fields the service computes; the UI shows the value and nothing of the rule (hand: observed values).
const computed = {
  mapped: "yes or no: whether the tag has an asset now. Shown as a badge.",
  decommissioned: "yes or no: whether the ERP took the asset out of service. Shown as a badge.",
  outcome: "A text the service writes. Values seen in the sample: opened a work request, joined a work request, parked: tag has no asset, dismissed.",
  status: "A text the service writes. Values seen in the sample: work order created, waiting on the ERP, closed, failed, declined.",
  occurrences: "How many signals the work request holds (1 plus each joined signal, as the sample shows).",
  attempt: "How many times the request was sent to the ERP (1 to 3 in the sample).",
  why: "A text the service writes. Values seen in the sample: The ERP did not answer three sends, The ERP declined the request.",
  change: "A text the service writes. Values seen in the sample: mapped, mapping removed.",
  open: "yes or no: the request is not closed, failed, declined or withdrawn (the sample's rule; the UI counts KPIs from it).",
  waitingOnErp: "yes or no: the request waits for an ERP answer.",
  minutesToWorkOrder: "Minutes from openedAt to workOrderCreatedAt.",
  minutesToClose: "Minutes from openedAt to the ERP closing the work order.",
  openWorkRequests: "The number of open work requests. The service counts it.",
  closedWorkRequests: "The number of closed work requests. The service counts it.",
};

// ---------------------------------------------------------------- views from the app
const viewKind = {}; const viewOwner = {}; const viewRegion = {};
for (const s of Object.values(cfg.surfaces)) for (const r of s.regions) {
  viewRegion[r.view] ??= { ...r, surface: s.name };
  viewOwner[r.view] ??= s.name;
  viewKind[r.view] = r.route.includes("{") ? "single" : r.view === "MaintenanceCounts" ? "global" : "list";
}
const identityOf = (view) => {
  const r = viewRegion[view];
  const m = /\{(\w+)\}/.exec(r.route); if (m) return m[1];
  const f = Object.keys(cfg.viewFields[view]); return f.find((x) => x.endsWith("Id"));
};
const evField = (ev, f) => { const x = events[ev]?.fields[f]; return x === undefined ? undefined : typeof x === "string" ? { type: x } : x; };
const unknown = [];
function buildView(view) {
  const kind = viewKind[view]; const ctx = ctxOfRoute(viewRegion[view].route);
  const types = cfg.viewFields[view]; const rd = reads[view];
  const fields = {};
  if (kind === "global") {
    for (const [f, t] of Object.entries(types)) fields[f] = { type: t, source: "generated", description: computed[f] };
    // Which events change the counts is a guess: the UI shows two numbers, nothing of how they move.
    const rdG = { WorkRequestOpened: "update", WorkOrderClosed: "update", WorkRequestFailed: "update", WorkRequestDeclined: "update", WorkRequestWithdrawn: "update" };
    return { "global-view": { name: view, description: "Assumed reads: the UI shows two counts and nothing of which facts move them.", reads: rdG, fields, legacy: legacyOfView(view) } };
  }
  const id = identityOf(view);
  const creates = Object.entries(rd).filter(([, k]) => k === "create").map(([e]) => e);
  for (const [f, t] of Object.entries(types)) {
    // 1. one create event carries it by name (or alias)
    if (creates.length > 1) {
      const on = {}; for (const c of creates) { const a = multiAlias[f]?.[c] ?? (alias[f]?.startsWith(c + ".") ? alias[f].split(".")[1] : f); if (evField(c, a)) on[c] = `event.${a}`; }
      if (computed[f]) { fields[f] = { type: t, source: "generated", description: computed[f] }; continue; }
      if (Object.keys(on).length === creates.length) { fields[f] = { type: t, source: "generated", on }; continue; }
    } else {
      const c = creates[0];
      if (f !== id && computed[f]) { fields[f] = { type: t, source: "generated", description: computed[f] }; continue; }
      if (evField(c, f)) { const opt = evField(c, f).optional; fields[f] = { type: t, from: `${c}.${f}`, ...(opt ? { optional: true } : {}) }; continue; }
      // 2. an update event of the view carries it
      const upd = Object.keys(rd).filter((e) => rd[e] !== "create");
      const a = alias[f]; const hit = a && upd.includes(a.split(".")[0]) ? a : upd.map((e) => evField(e, f) && `${e}.${f}`).find(Boolean);
      if (hit) { fields[f] = { type: t, optional: true, from: hit }; continue; }
    }
    // 3. a matched read: an event of the same context, keyed by another id the row holds
    const m = Object.entries(events).find(([n, e]) => e.context === ctx && !(n in rd) && evField(n, f) && e.tags.some((k) => k !== id && k !== f && k in types));
    if (m) { const k = m[1].tags.find((x) => x !== id && x !== f && x in types); fields[f] = { type: t, source: "generated", match: [k], optional: true, on: { [m[0]]: `event.${f}` } }; continue; }
    // 4. the UI cannot say
    const other = Object.entries(events).find(([, e]) => Object.keys(e.fields).includes(f));
    fields[f] = { type: t, optional: true, description: `Origin unknown: the UI shows it, and no event this view reads carries it${other ? ` (${other[0]}.${f} has a field of that name${other[1].context !== ctx ? `, in ${other[1].context}` : ""})` : ""}.` };
    unknown.push(`${view}.${f}`);
  }
  const v = { name: view, identity: id, reads: rd, fields };
  if (kind === "single") { const list = listOf(view); if (list) v["keyed-by"] = `${list}.${id}`; }
  return { [`${kind}-view`]: { ...v, legacy: legacyOfView(view) } };
}
function listOf(single) {
  const s = cfg.surfaces[viewOwner[single]]; const id = identityOf(single);
  return s.regions.find((r) => r.role === "main" && identityOf(r.view) === id && viewKind[r.view] === "list")?.view;
}
function legacyOfView(view) {
  const r = viewRegion[view];
  return { name: `GET ${r.route}`, location: `src/surfaces/surfaces.gen.json#surfaces.${r.surface}.regions.${r.key}`,
    evidence: [{ kind: "ui", ref: `${r.component}${r.rich ? " + " + r.rich.component : ""} on /${personaSlug[cfg.surfaces[r.surface].actor]}${cfg.surfaces[r.surface].path}` }] };
}

// ---------------------------------------------------------------- slices
const taskEvent = { MapTagToAsset: "TagMappedToAsset", UnmapTag: "TagUnmapped", UnmapTagOfDecommissionedAsset: "TagOfDecommissionedAssetUnmapped",
  RetryParkedSignal: "ParkedSignalRetried", RetryParkedSignalAsPlanner: "ParkedSignalRetried", DismissParkedSignal: "ParkedSignalDismissed",
  RetryWorkRequest: "WorkRequestRetried", WithdrawWorkRequest: "WorkRequestWithdrawn" };
const inputAlias = { DismissParkedSignal: { reason: "dismissReason" }, WithdrawWorkRequest: { reason: "withdrawReason" } };
const owned = new Set();
const slices = {};
const viewsSeen = new Set();
function querySlice(s) {
  const views = s.regions.map((r) => r.view).filter((v) => !viewsSeen.has(v));
  views.forEach((v) => viewsSeen.add(v));
  if (!views.length) return;
  const extra = s.name === "PlantMap" ? " The plant overview also shows the KPI tiles, the asset timeline and the mapping changes; their views live in KpiPanel, AssetTimelineList and AssetMappingChangeList (PlantOverview.tsx)." : "";
  slices[`Show${s.name}`] = {
    pattern: "query",
    description: `${s.title}: what the ${s.actor} sees at /${personaSlug[s.actor]}${s.path}.${extra}`,
    legacy: { name: s.name, location: `src/surfaces/surfaces.gen.json#surfaces.${s.name}`,
      evidence: [{ kind: "ui", ref: `/${personaSlug[s.actor]}${s.path}`, note: `Title '${s.title}'. Empty text: '${s.empty}'.` }, { kind: "code", ref: "src/components/strandvig/SurfaceView.tsx" }] },
    screen: { name: s.name, actor: s.actor },
    views: views.map(buildView),
  };
}
function commandSlice(t) {
  if (slices[t.name]) return;
  const ev = taskEvent[t.name]; const launch = t.launch[0];
  const screenFields = {}; const cmdFields = {};
  for (const i of t.inputs) {
    const type = i.input === "EntityPicker" ? "uuid" : "string";
    screenFields[i.name] = { type, description: i.input === "EntityPicker" ? `Picked from ${i.from} (shows ${i.label}).` : "A free text box (Textarea)." };
    const evName = inputAlias[t.name]?.[i.name] ?? i.name;
    cmdFields[evName] = { type, from: `screen.${i.name}`, ...(i.input === "EntityPicker" ? { lookup: { view: i.from, value: i.value, label: i.label } } : {}) };
  }
  const e = events[ev];
  const actor = cfg.surfaces[launch.from].actor;
  slices[t.name] = {
    pattern: "command",
    description: `${t.title}: a drawer (TaskDrawer) launched as a ${launch.as} from ${launch.from}. The service answers; the UI shows a toast '${t.title}: sent' or the service's error message.`,
    legacy: { name: `POST ${t.route}`, location: `src/surfaces/surfaces.gen.json#tasks.${t.name}`,
      evidence: [{ kind: "ui", ref: `/${personaSlug[actor]}${cfg.surfaces[launch.from].path}`, note: `Drawer '${t.title}', button '${t.submit}'.` }, { kind: "code", ref: "src/components/strandvig/TaskDrawer.tsx" }, { kind: "code", ref: "src/api/sample/fetch.ts", note: "The sample acknowledges every command and changes nothing." }] },
    screen: { name: `${t.name}Drawer`, actor, fields: screenFields },
    command: { name: t.name, description: `The ${actor} asks the service to ${t.title.toLowerCase()}.`, fields: cmdFields },
    emits: [{ event: ev }],
  };
  owned.add(ev);
}
// Timeline: the navigation order per persona; a command slice right after the first surface that launches it.
for (const actor of ["ControlEngineer", "AssetManager", "MaintenancePlanner"]) {
  for (const sName of cfg.navigation[actor].items) {
    const s = cfg.surfaces[sName]; querySlice(s);
    for (const t of Object.values(cfg.tasks)) if (t.launch.some((l) => l.from === sName)) commandSlice(t);
  }
}

// ---------------------------------------------------------------- tests from the sample data
const sym = (prefix, row, key) => `$${prefix}${String(row[key]).replace(/[^0-9A-Za-z]/g, "")}`;
const tagSym = (t) => "$tag" + String(t.tagName).replace(/\W/g, "");
const assetSym = (a) => "$asset" + a.assetNumber;
const evValues = (ev, row, ids) => Object.fromEntries(Object.keys(events[ev].fields).filter((f) => row[f] !== undefined && row[f] !== null && events[ev].fields[f]?.source !== "generated" || ids[f]).map((f) => [f, ids[f] ?? row[f]]));
function addQueryTest(slice, view, ev, rows, idsOf, name) {
  const v = slices[slice].views.map((x) => Object.values(x)[0]).find((x) => x.name === view);
  const given = rows.map((r) => ({ event: ev, values: evValues(ev, r, idsOf(r)) }));
  const expect = rows.map((r) => Object.fromEntries(Object.entries(v.fields).filter(([, d]) => d.from?.startsWith(ev + ".")).map(([f, d]) => [f, idsOf(r)[f] ?? r[d.from.split(".")[1]]])));
  slices[slice].tests ??= {};
  slices[slice].tests[name] = { description: "Rows from the app's sample data (src/api/sample/data.ts); only the fields the create event fills are checked.", given, then: [{ view, rows: expect }] };
}
const assetIds = (a) => ({ assetId: assetSym(a) });
const tagIds = (t) => ({ tagId: tagSym(t) });
const [kv2pump3, kv2motor] = sample.assets;
addQueryTest("ShowAssetList", "Assets", "AssetRegistered", [kv2pump3, kv2motor], assetIds, "ListsDhPump3AndItsMotor");
addQueryTest("ShowTagList", "Tags", "TagConfigured", [sample.tags[0], sample.tags[13]], tagIds, "ListsAMappedAndASpareTag");
addQueryTest("ShowPlantMap", "Plants", "PlantKnown", sample.plants, (p) => ({ plantId: "$plant" + p.plantCode }), "ShowsStrandvigAndSoeholmOnTheMap");
addQueryTest("ShowSignalList", "Signals", "SignalTakenIn", [sample.signals[0], sample.signals[2]], (s) => ({ signalId: sym("signal", s, "sourceRef") }), "ListsAnAlarmAndAFinding");
addQueryTest("ShowTagTrendList", "TagValues", "TagValueSampled", sample.values.slice(0, 2), (v) => ({ sampleId: "$sample" + v.sampleId.slice(-3), seriesId: "$seriesVT301" }), "ShowsTwoVibrationValues");
// TagsToMap: the row ends when the tag gets an asset.
{
  const spare = sample.tags[13];
  slices.ShowTagsToMap.tests = { DropsATagOnceItIsMapped: {
    description: "As the sample shows: only tags with no asset are listed (fetch.ts filters !mapped). That a mapping removes the row is assumed.",
    given: [{ event: "TagConfigured", values: evValues("TagConfigured", spare, tagIds(spare)) }, { event: "TagConfigured", values: evValues("TagConfigured", sample.tags[14], tagIds(sample.tags[14])) },
      { event: "TagMappedToAsset", values: { tagId: tagSym(spare), assetId: assetSym(kv2pump3) } }],
    then: [{ view: "TagsWithoutAsset", rows: [{ tagId: tagSym(sample.tags[14]), tagName: sample.tags[14].tagName, plantCode: sample.tags[14].plantCode }] }] } };
}
// Command tests: the only behaviour the app shows is "accepted" (the sample answers 200).
const cmdTests = {
  MapTagToAsset: { AcceptsMappingTheSpareVibrationChannelToPump3: { when: { tagId: tagSym(sample.tags[13]), assetId: assetSym(kv2pump3), note: "Sensor moved from pump 2" }, then: { tagId: tagSym(sample.tags[13]), assetId: assetSym(kv2pump3), note: "Sensor moved from pump 2", mappedBy: "Mette Holm" } } },
  UnmapTag: { AcceptsRemovingTheMappingOfPump3Vibration: { when: { tagId: tagSym(sample.tags[0]), reason: "Spare tag, sensor removed" }, then: { tagId: tagSym(sample.tags[0]), reason: "Spare tag, sensor removed", unmappedBy: "Mette Holm" } } },
  UnmapTagOfDecommissionedAsset: { AcceptsRemovingTheMappingOfTheOldPump2Motor: { when: { tagId: tagSym(sample.tags[3]), assetId: assetSym(sample.assets[3]), reason: "Motor replaced" }, then: { tagId: tagSym(sample.tags[3]), assetId: assetSym(sample.assets[3]), reason: "Motor replaced" } } },
  RetryParkedSignal: { AcceptsRetryingTheParkedPressureAlarm: { when: { signalId: "$signalSCADA4408" }, then: { signalId: "$signalSCADA4408" } } },
  RetryParkedSignalAsPlanner: { AcceptsRetryingTheParkedFlowAlarm: { when: { signalId: "$signalSCADA4409" }, then: { signalId: "$signalSCADA4409" } } },
  DismissParkedSignal: { AcceptsDismissingTheParkedFlowAlarm: { when: { signalId: "$signalSCADA4409", dismissReason: "Expected during start-up" }, then: { signalId: "$signalSCADA4409", dismissReason: "Expected during start-up" } } },
  RetryWorkRequest: { AcceptsRetryingTheFailedFlueGasRequest: { when: { workRequestId: "$flueGasRequest" }, then: { workRequestId: "$flueGasRequest" } } },
  WithdrawWorkRequest: { AcceptsWithdrawingTheDeclinedStatorRequest: { when: { workRequestId: "$statorRequest", withdrawReason: "Duplicate of work order 4002318" }, then: { workRequestId: "$statorRequest", withdrawReason: "Duplicate of work order 4002318" } } },
};
for (const [s, tests] of Object.entries(cmdTests)) {
  slices[s].tests = Object.fromEntries(Object.entries(tests).map(([n, x]) => [n, {
    description: "The app shows only that the service accepts (the sample answers 200 with no state change). The event and its values are assumed.",
    when: { values: x.when }, then: [{ event: taskEvent[s], values: x.then }] }]));
}

// ---------------------------------------------------------------- events out
const eventsOut = Object.fromEntries(Object.entries(events).map(([n, e]) => [n, {
  context: e.context, tags: e.tags, description: e.description,
  legacy: { name: "not visible in the UI", location: e.ev },
  fields: Object.fromEntries(Object.entries(e.fields).map(([f, x]) => [f, typeof x === "string" ? (owned.has(n) || e.tags.includes(f) ? { type: x, ...(e.tags.includes(f) && !owned.has(n) ? {} : {}) } : x) : x])),
}]));

const model = {
  kairos: "0",
  model: "LovablePlantOverviewAsIs",
  description: "The Lovable prototype 'plant-overview-studio' (tag lovable-raw, commit 591537e5), read as an as-is system: its screens, drawers, lists and sample data. Every event, its fields and every view's reads are guesses from what the UI shows; the open questions are in docs/research/slicify-a-ui-prototype.md.",
  actors: { MaintenancePlanner: { description: cfg.personas.MaintenancePlanner.job }, ControlEngineer: { description: cfg.personas.ControlEngineer.job }, AssetManager: { description: cfg.personas.AssetManager.job } },
  contexts: {
    SignalMapping: { description: "Routes under /signal-mapping: plants, assets, tags and their mappings.",
      withoutViews: { changeId: { single: "The app has no page for one mapping change: TagMappingChanges and MappingChangesOfAssets are lists with no detail region (surfaces.gen.json)." } } },
    Maintenance: { description: "Routes under /maintenance: signals, parked signals and work requests to the ERP." },
    Measurements: { description: "Routes under /measurements: tag series and sampled values." },
  },
  events: eventsOut,
  slices,
};
const out = join(here, "lovable-asis.kairos.yml");
const header = `# Generated by slice-from-surfaces.mjs from ${SRC} at 591537e5 (lovable-raw), then validated.\n# Draft as-is model (emf-bmh2k.2). Do not hand-edit without re-running the script; see the script header.\n`;
writeFileSync(out, header + YAML.stringify(model, { lineWidth: 0, aliasDuplicateObjects: false }));
console.log(`wrote ${out}: ${Object.keys(slices).length} slices, ${Object.keys(events).length} events, ${unknown.length} view fields of unknown origin`);
console.log(unknown.join("\n"));
