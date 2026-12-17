// The messages of the plant simulator (deploy/simulator.mjs, ep-5w0): the foreign systems' messages that a demo visitor
// can send, in the shapes of contracts/asyncapi.yaml and contracts/schemas. Pure: no app, no broker. Hand-written, demo
// only. A visitor picks a fixed choice; the server builds the whole message, so no visitor text reaches the broker.
// The ids are the seeded demo data of seed/seed.mjs (tags, assets, plants), so the effect shows in the app.

/** The demo people of seed.mjs: the screens a link opens are the screens of this person. */
export const PEOPLE = {
  mette: { id: "27ca4098-6fc7-404a-8ed8-046de17e1095", role: "ot-engineer", name: "Mette Holm (control engineer)" },
  jonas: { id: "40728264-86b1-4bb9-8aed-169f391ef1d0", role: "maintenance-planner", name: "Jonas Vestergaard (planner)" },
  sofie: { id: "5c77a972-08c2-45a8-8cfe-f18773953bf2", role: "asset-manager", name: "Sofie Lund (asset manager)" },
};

/** The app screen where the effect of an action shows, and the person who sees that screen. */
export const SCREENS = {
  signals: { path: "/signals", label: "Alarms and findings", person: "mette" },
  tagsToMap: { path: "/tags/to-map", label: "Sensors without equipment", person: "mette" },
  assets: { path: "/assets", label: "Equipment", person: "sofie" },
  workRequests: { path: "/work-requests", label: "Work requests", person: "jonas" },
};

// SCADA alarms on the seeded tags, with the limits that seed.mjs configures. The tags KV2.P03.VT301, KV2.P03.PT303,
// KV2.T01.PT101 and KV2.K01.TT205 are mapped to an asset, so their alarm opens or joins a work request. KV2.P03.TT302 is
// not mapped (its sensor is out for calibration), so its alarm goes on hold.
export const ALARMS = [
  { id: "vt301-hi", tagName: "KV2.P03.VT301", condition: "HI", priority: 2, unit: "mm/s", limitValue: 7.1, measuredValue: 7.8, normalValue: 3.4, alarmText: "DH pump 3 motor vibration high" },
  { id: "pt303-lo", tagName: "KV2.P03.PT303", condition: "LO", priority: 3, unit: "bar", limitValue: 5.0, measuredValue: 4.4, normalValue: 6.3, alarmText: "DH pump 3 discharge pressure low" },
  { id: "pt101-lolo", tagName: "KV2.T01.PT101", condition: "LOLO", priority: 1, unit: "bar", limitValue: 1.2, measuredValue: 1.0, normalValue: 2.6, alarmText: "Turbine 1 lube oil pressure very low" },
  { id: "tt205-hi", tagName: "KV2.K01.TT205", condition: "HI", priority: 2, unit: "°C", limitValue: 195, measuredValue: 208, normalValue: 172, alarmText: "Boiler 1 flue gas temperature high" },
  { id: "tt302-hi", tagName: "KV2.P03.TT302", condition: "HI", priority: 2, unit: "°C", limitValue: 110, measuredValue: 117, normalValue: 79, alarmText: "DH pump 3 motor winding temperature high (sensor not linked)" },
];

// Condition monitoring findings on the seeded vibration and temperature tags.
export const FINDINGS = [
  { id: "vt301-brg", tagName: "KV2.P03.VT301", diagnosisCode: "BRG-OUTER-RACE", diagnosis: "Outer race defect on the drive-end bearing", severityZone: "C", recommendation: "Replace the bearing within 4 weeks." },
  { id: "vt301-align", tagName: "KV2.P03.VT301", diagnosisCode: "MISALIGNMENT", diagnosis: "Coupling misalignment between motor and pump", severityZone: "B", recommendation: "Check the alignment at the next planned stop." },
  { id: "pt303-cav", tagName: "KV2.P03.PT303", diagnosisCode: "CAVITATION", diagnosis: "Cavitation noise on the suction side", severityZone: "B", recommendation: "Check the suction strainer and the inlet pressure." },
];
export const ANALYSTS = ["K. Dahl", "L. Brandt"];

// New historian tags: a free number from the range of each template is the tag name. The ranges are clear of the tags
// of seed.mjs and history-plan.mjs. The app shows a new tag under Sensors without equipment until someone maps it.
export const TAG_TEMPLATES = [
  { id: "p03-vt", prefix: "KV2.P03.VT", from: 350, to: 399, description: "DH pump 3 bearing vibration, non-drive end", engineeringUnit: "mm/s", plantCode: "KV2", limits: { hiLimit: 7.1, hiHiLimit: 9.0 } },
  { id: "k01-tt", prefix: "KV2.K01.TT", from: 250, to: 299, description: "Boiler 1 economiser outlet water temperature", engineeringUnit: "°C", plantCode: "KV2", limits: { hiLimit: 160, hiHiLimit: 175 } },
  { id: "t01-pt", prefix: "KV2.T01.PT", from: 150, to: 199, description: "Turbine 1 control oil pressure", engineeringUnit: "bar", plantCode: "KV2", limits: { loLoLimit: 8.0, loLimit: 9.5 } },
];

// New ERP assets. The simulator's asset numbers start at 39000001, so it decommissions only its own assets, never the
// seeded equipment of the demo story.
export const SIM_ASSET_BASE = 39000000;
export const ASSET_TEMPLATES = [
  { id: "kv2-booster", name: "DH booster pump", assetClass: "PUMP", plantCode: "KV2", area: "KV2-FJV", flPrefix: "KV2-FJV-B", latitude: 55.65111, longitude: 12.40059 },
  { id: "kv1-fwp", name: "Feed water pump", assetClass: "PUMP", plantCode: "KV1", area: "KV1-KED", flPrefix: "KV1-KED-K02-P", latitude: 55.74138, longitude: 12.57762 },
  { id: "sh1-hx", name: "Heat exchanger", assetClass: "EXCHANGER", plantCode: "SH1", area: "SH1-FJV", flPrefix: "SH1-FJV-HX", latitude: 55.63429, longitude: 12.47426 },
];

// The ERP's answers to a work request.
export const PLANNER_GROUPS = ["MEC", "ELE", "INS"];
export const DECLINE_REASONS = [
  { id: "fl-blocked", reasonCode: "FL-BLOCKED", reasonText: "The functional location is blocked for a planned overhaul." },
  { id: "duplicate", reasonCode: "DUPLICATE", reasonText: "A work order for this equipment is open already." },
  { id: "no-budget", reasonCode: "NO-BUDGET", reasonText: "No budget is left on the cost centre this quarter." },
];

const today = (now) => new Date(now).toISOString().slice(0, 10);
const instant = (now) => new Date(now).toISOString();

/** The first free number of a range, or null when the names in use take the whole range. */
export function freeNumber(prefix, from, to, namesInUse) {
  const used = new Set(namesInUse);
  for (let n = from; n <= to; n++) if (!used.has(`${prefix}${n}`)) return n;
  return null;
}

/** The next free simulator asset number (39000001 and up) after the asset numbers in use. */
export function nextAssetNumber(numbersInUse) {
  const own = numbersInUse.map(Number).filter((n) => n > SIM_ASSET_BASE && n < SIM_ASSET_BASE + 1_000_000);
  return String(own.length === 0 ? SIM_ASSET_BASE + 1 : Math.max(...own) + 1);
}

/** A message: the exchange and routing key of contracts/asyncapi.yaml, the payload, and the publish options of seed.mjs. */
const message = (exchange, routingKey, payload, options = {}) => ({ exchange, routingKey, payload, options });

/** SCADA: an alarm became active (Scada.AlarmRaised, ot.scada.alarms alarm.raised). */
export function alarmRaised(alarm, otEventId, now) {
  const { tagName, condition, priority, measuredValue, unit, limitValue, alarmText } = alarm;
  return message("ot.scada.alarms", "alarm.raised", { otEventId, tagName, condition, priority, measuredValue, unit, limitValue, alarmText, raisedAt: instant(now) });
}

/** SCADA: an active alarm went back to normal (Scada.AlarmReturnedToNormal, ot.scada.alarms alarm.returned-to-normal). */
export function alarmReturnedToNormal(alarm, otEventId, now) {
  const { tagName, condition, unit, normalValue } = alarm;
  return message("ot.scada.alarms", "alarm.returned-to-normal", { otEventId, tagName, condition, measuredValue: normalValue, unit, returnedAt: instant(now) });
}

/** Condition monitoring: a finding (ConditionMonitoring.FindingReported, ot.cm.events finding.reported). */
export function findingReported(finding, cmFindingId, analyst, now) {
  const { tagName, diagnosisCode, diagnosis, severityZone, recommendation } = finding;
  return message("ot.cm.events", "finding.reported", { cmFindingId, tagName, diagnosisCode, diagnosis, severityZone, recommendation, analyst, reportedAt: instant(now) });
}

/** Historian: a new tag (Scada.TagConfigured, ot.historian.events tag.configured). No message_id, as in seed.mjs: two
 *  translations take it in, and the app's inbox would drop the second copy of one message_id (emf-g2v0w). */
export function tagConfigured(template, number, now) {
  const { prefix, description, engineeringUnit, plantCode, limits } = template;
  return message("ot.historian.events", "tag.configured",
    { tagName: `${prefix}${number}`, tagDescription: description, engineeringUnit, plantCode, configuredAt: instant(now), ...limits }, { noId: true });
}

/** ERP: a new asset (Erp.AssetRegistered, it.erp.assets asset.registered). */
export function assetRegistered(template, assetNumber, now) {
  const seq = Number(assetNumber) - SIM_ASSET_BASE;
  const { name, assetClass, plantCode, area, flPrefix, latitude, longitude } = template;
  const offset = (seq % 10) * 0.00004;
  return message("it.erp.assets", "asset.registered", {
    assetNumber, assetName: `${name} ${seq}`, functionalLocation: `${flPrefix}${String(seq).padStart(2, "0")}`, assetClass, plantCode,
    registeredOn: today(now), areaLocation: area, parentFunctionalLocation: area,
    latitude: +(latitude + offset).toFixed(6), longitude: +(longitude + offset).toFixed(6),
  });
}

/** ERP: an asset went out of service (Erp.AssetDecommissioned, it.erp.assets asset.decommissioned). */
export function assetDecommissioned(assetNumber, now) {
  return message("it.erp.assets", "asset.decommissioned", { assetNumber, decommissionedOn: today(now) });
}

/** ERP: a work order for a work request (Erp.WorkOrderCreated, it.erp.workorders workorder.created). */
export function workOrderCreated(workRequestId, workOrderNumber, plannerGroup, now) {
  return message("it.erp.workorders", "workorder.created", { workRequestId, workOrderNumber, plannerGroup, createdAt: instant(now) });
}

/** ERP: a work request declined (Erp.WorkOrderRequestDeclined, it.erp.workorders workorder.request-declined). */
export function workOrderRequestDeclined(workRequestId, reason, now) {
  return message("it.erp.workorders", "workorder.request-declined",
    { workRequestId, reasonCode: reason.reasonCode, reasonText: reason.reasonText, declinedAt: instant(now) });
}

/** The exchanges the tap queue listens to: the OT exchanges, the ERP exchanges and the app's own DMZ exchanges. */
export const tapsExchange = (name) => /^(ot\.|it\.erp\.|dmz\.)/.test(name);

/** The binding keys that take every message of an exchange of this type. A direct exchange has no wildcard: the tap
 *  takes only its messages with an empty routing key and the keys it is given. */
export function tapBindingKeys(type, knownKeys = []) {
  if (type === "topic") return ["#"];
  if (type === "fanout" || type === "headers") return [""];
  return ["", ...knownKeys];
}

/** A rate limit per key (a client address): at most `limit` hits in a sliding window of `windowMs`. */
export function rateLimiter(limit, windowMs) {
  const hits = new Map();
  return {
    /** Records a hit when the key is under the limit; returns the milliseconds to wait, 0 when the hit counts. */
    take(key, now = Date.now()) {
      const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
      if (recent.length >= limit) {
        hits.set(key, recent);
        return windowMs - (now - recent[0]);
      }
      recent.push(now);
      hits.set(key, recent);
      if (hits.size > 10_000) for (const [k, v] of hits) if (v.every((t) => now - t >= windowMs)) hits.delete(k);
      return 0;
    },
  };
}
