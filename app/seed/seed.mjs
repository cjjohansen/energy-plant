#!/usr/bin/env node
// Seed a running Strandvig app (Development host, Kairos:Broker=true) with a believable morning at the Søholm plant
// (KV2), with three more plants around Greater Copenhagen for the map. Phase 8 of the energy IT/OT course run
/// (emf-zh56e.11); plants, coordinates, functional locations, alarm limits and 24 h of tag values since emf-bmh2k.4;
// the alarm status per asset and the limits on the trend since its second pass (emf-bmh2k.3). Not generated: the seed sidecar (ADR-0141) names only
// the people; example-data steps are not in the factory yet, so this script does what a seed runner will do.
//
// No event is written directly. The data comes in the two ways it comes in production:
//   - the foreign systems publish their messages on RabbitMQ (the exchanges of strandvig.kairos.bindings.yml), sent
//     here through the RabbitMQ management API: the ERP registers plants and assets, the historian configures tags
//     (with alarm limits) and reports a value every 15 minutes, SCADA raises alarms, condition monitoring reports a
//     finding, the ERP answers work requests;
//   - the people of strandvig.kairos.seed.yml send commands to the app with the development headers: Mette (control
//     engineer) maps and unmaps tags and dismisses a parked signal, Jonas (planner) retries a parked signal, Sofie
//     (asset manager) removes the mapping of a tag whose asset went out of service.
//
// Six weeks of history (emf-r3fhn, history.mjs): work requests on their own tags, opened, answered, closed or declined
// over the 42 days before today, so the KPI tiles, the opened-per-day line, the backlog age and the plant pins show real
// numbers. The app stamps a work request with its own clock, so the seed moves the app's demo clock (PUT /dev/clock,
// ADR-0151) to each step; the app needs Development or KAIROS_DEMO=1, and outside Development the seed needs the app's
// KAIROS_DEMO_CLOCK_TOKEN in its environment (emf-kp4op; deploy/start.sh sets it). The clock is the real time again afterwards.
//
// Usage: node seed.mjs [appUrl] [--rabbit <management url>] [--ids <file>] [--history-only]
//   appUrl    the app (not the vite server); default $KAIROS_APP_URL, else http://localhost:5080
//   --rabbit  the RabbitMQ management API; default http://kairos:kairos@localhost:15672
//   --ids     write the ids of the seeded rows as JSON (for scripts/web-shots.mjs --params; the screens have none now)
//   --history-only  only the six weeks of history, on a database seeded without it (deploy/seed-once.mjs, emf-u55r9)
// Run it once on an empty database and a fresh broker.
import { writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { demoClock } from "./demo-clock.mjs";
import { seedHistory } from "./history.mjs";
import { historyTags } from "./history-plan.mjs";

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const positional = args.filter((a, i) => !a.startsWith("--") && !args[i - 1]?.startsWith("--"));
const base = (positional[0] ?? process.env.KAIROS_APP_URL ?? "http://localhost:5080").replace(/\/$/, "");
const rabbit = new URL(opt("--rabbit") ?? "http://kairos:kairos@localhost:15672");
const idsFile = opt("--ids");

// The sign-in of a seed person: the same uuid as dsl/kairos/tools/lib/seed.mjs personId and the generated picker.
const personId = (key) => {
  const h = createHash("sha256").update(`kairos-seed:${key}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const METTE = { id: personId("mette"), roles: "ot-engineer" };
const JONAS = { id: personId("jonas"), roles: "maintenance-planner" };
const SOFIE = { id: personId("sofie"), roles: "asset-manager" };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const now = Date.now();
const at = (minutesAgo) => new Date(now - minutesAgo * 60_000).toISOString();

/** Publish one foreign message on its exchange, as the foreign system does. quiet: print only a failure. noId: send no
 *  message_id, for a message two translations receive (TagConfigured): the app's inbox drops the second queue's copy of
 *  one message_id as a duplicate (factory bug emf-g2v0w). Without one, each copy gets its own envelope id. */
async function publish(exchange, routingKey, payload, { quiet = false, noId = false } = {}) {
  const auth = "Basic " + Buffer.from(`${decodeURIComponent(rabbit.username)}:${decodeURIComponent(rabbit.password)}`).toString("base64");
  const res = await fetch(`${rabbit.origin}/api/exchanges/%2F/${encodeURIComponent(exchange)}/publish`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: auth },
    body: JSON.stringify({
      properties: noId ? { content_type: "application/json" } : { content_type: "application/json", message_id: crypto.randomUUID() },
      routing_key: routingKey,
      payload: JSON.stringify(payload),
      payload_encoding: "string",
    }),
  });
  const body = await res.json().catch(() => ({}));
  const ok = res.ok && body.routed === true;
  if (!ok || !quiet) console.log(`${ok ? "pub" : "ERR"} ${exchange} ${routingKey} ${ok ? "" : res.status + " " + JSON.stringify(body)}`);
  if (!ok) throw new Error(`publish ${exchange} ${routingKey}`);
}

/** Send one command as a person. */
async function send(who, path, body) {
  const res = await fetch(base + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID(), "X-Dev-User": who.id, "X-Dev-Roles": who.roles },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  const ok = res.status === 201 || res.status === 204;
  console.log(`${ok ? "ok " : "ERR"} ${res.status} ${path} ${ok ? "" : text}`);
  if (!ok) throw new Error(`${path} ${res.status}`);
}

/** Read a view as a person. */
async function read(who, path) {
  const res = await fetch(base + path, { headers: { "X-Dev-User": who.id, "X-Dev-Roles": who.roles } });
  if (!res.ok) throw new Error(`GET ${path} ${res.status}`);
  return res.json();
}

/** Wait until a view as a person has rows that satisfy the test (the projections are asynchronous). */
async function until(who, path, test, what) {
  for (let i = 0; i < 80; i++) {
    const rows = await read(who, path);
    if (test(rows)) return rows;
    await sleep(250);
  }
  throw new Error(`timed out waiting for ${what} (${path})`);
}

// --history-only (emf-u55r9): only the six weeks of history (step 3b), on a database seeded without it. The assets of
// the history tags must exist. deploy/seed-once.mjs runs it when the history marker shows that the history is missing.
if (args.includes("--history-only")) {
  const assetRows = await read(METTE, "/signal-mapping/assets");
  const assets = Object.fromEntries(assetRows.map((a) => [a.assetNumber, a.assetId]));
  const absent = [...new Set(historyTags.map((t) => t[4]))].filter((number) => !assets[number]);
  if (absent.length > 0) throw new Error(`the assets of the history tags are not in the app: ${absent.join(", ")}`);
  const history = await seedHistory({ publish, send, read, until, clock: demoClock(base, METTE), mette: METTE, jonas: JONAS, assets });
  console.log(`seeded: the history only, ${history.requests} work requests over six weeks`);
  process.exit(0);
}

// 1. The ERP registers the plants (the top of the functional location tree) with their coordinates: Søholm and
//    Strandvig as in the model's tests, and two heating stations of the Greater Copenhagen grid. Then the assets, each
//    with its area, its parent functional location and coordinates a few metres apart on the plant's site.
const plants = [
  // [plantCode, plantName, latitude, longitude, plantKind]: the kind of plant as the ERP codes it (emf-bmh2k.16).
  ["KV1", "Strandvig Kraftvarmeværk", 55.7412, 12.5773, "CHP"],
  ["KV2", "Søholm Kraftvarmeværk", 55.65102, 12.40011, "CHP"],
  ["SH1", "Hvidovre Varmecentral", 55.6342, 12.4741, "HEAT_ONLY"],
  ["SH2", "Ballerup Spidslastcentral", 55.7296, 12.3581, "PEAK_LOAD"],
];
for (const [plantCode, plantName, latitude, longitude, plantKind] of plants)
  await publish("it.erp.assets", "plant.registered", { plantCode, plantName, latitude, longitude, plantKind });
const site = Object.fromEntries(plants.map(([code, , lat, lon]) => [code, [lat, lon]]));
// A place on the plant's site: dx and dy in about 10 m steps east and north of the plant's coordinates.
const near = (plantCode, dx, dy) => [+(site[plantCode][0] + dy * 0.00009).toFixed(6), +(site[plantCode][1] + dx * 0.00016).toFixed(6)];

// [assetNumber, assetName, functionalLocation, assetClass, plantCode, registeredOn, areaLocation, parent, dx, dy]
const assets = [
  ["10023418", "DH pump 3", "KV2-FJV-P03", "PUMP", "KV2", "2019-04-02", "KV2-FJV", "KV2-FJV", 3, 1],
  ["10023417", "DH pump 3 motor", "KV2-FJV-P03-M", "MOTOR", "KV2", "2019-04-02", "KV2-FJV", "KV2-FJV-P03", 3, 1],
  ["10019876", "DH pump 2 motor (2011)", "KV2-FJV-P02-M", "MOTOR", "KV2", "2011-09-14", "KV2-FJV", "KV2-FJV-P02", 2, 1],
  ["10031002", "DH pump 2 motor (2026)", "KV2-FJV-P02-M", "MOTOR", "KV2", "2026-11-18", "KV2-FJV", "KV2-FJV-P02", 2, 1],
  ["10017701", "Boiler 1", "KV2-KED-K01", "BOILER", "KV2", "2008-06-30", "KV2-KED", "KV2-KED", -2, 2],
  ["10017740", "Boiler 1 flue gas fan", "KV2-KED-K01-FGF", "FAN", "KV2", "2008-06-30", "KV2-KED", "KV2-KED-K01", -3, 2],
  ["10017702", "Turbine 1 lube oil system", "KV2-TUR-T01-LO", "SYSTEM", "KV2", "2008-06-30", "KV2-TUR", "KV2-TUR-T01", 0, -2],
  ["10011001", "Boiler 2", "KV1-KED-K02", "BOILER", "KV1", "2004-05-12", "KV1-KED", "KV1-KED", 1, 2],
  ["10011020", "Feed water pump 2", "KV1-KED-K02-P02", "PUMP", "KV1", "2004-05-12", "KV1-KED", "KV1-KED-K02", 2, 2],
  ["10011110", "DH main pump 1", "KV1-FJV-P01", "PUMP", "KV1", "2012-08-20", "KV1-FJV", "KV1-FJV", -2, 0],
  ["20004410", "Heat exchanger HX1", "SH1-FJV-HX1", "EXCHANGER", "SH1", "2015-03-11", "SH1-FJV", "SH1-FJV", 0, 0],
  ["20004420", "Circulation pump C1", "SH1-FJV-C01", "PUMP", "SH1", "2015-03-11", "SH1-FJV", "SH1-FJV", 1, 0],
  ["20007701", "Peak load boiler 1", "SH2-KED-K01", "BOILER", "SH2", "2018-10-01", "SH2-KED", "SH2-KED", 0, 1],
];
for (const [assetNumber, assetName, functionalLocation, assetClass, plantCode, registeredOn, areaLocation, parentFunctionalLocation, dx, dy] of assets) {
  const [latitude, longitude] = near(plantCode, dx, dy);
  await publish("it.erp.assets", "asset.registered", {
    assetNumber, assetName, functionalLocation, assetClass, plantCode, registeredOn, areaLocation, parentFunctionalLocation, latitude, longitude,
  });
}

// 2. The historian configures the tags, with the alarm limits the SCADA has for them (a limit it has not is left out).
// [tagName, tagDescription, engineeringUnit, limits]
const tags = [
  ["KV2.P03.VT301", "DH pump 3 motor bearing vibration, drive end", "mm/s", { hiLimit: 7.1, hiHiLimit: 9.0 }],
  ["KV2.P03.TT302", "DH pump 3 motor winding temperature", "°C", { hiLimit: 110, hiHiLimit: 125 }],
  ["KV2.P03.PT303", "DH pump 3 discharge pressure", "bar", { loLoLimit: 4.0, loLimit: 5.0, hiLimit: 9.5 }],
  ["KV2.P02.VT201", "DH pump 2 motor bearing vibration, drive end", "mm/s", { hiLimit: 7.1, hiHiLimit: 9.0 }],
  ["KV2.P02.TT202", "DH pump 2 motor winding temperature", "°C", { hiLimit: 110, hiHiLimit: 125 }],
  ["KV2.K01.TT205", "Boiler 1 flue gas temperature after economiser", "°C", { hiLimit: 195, hiHiLimit: 220 }],
  ["KV2.K01.TT299", "Boiler 1 spare temperature input", "°C", { hiLimit: 150 }],
  ["KV2.T01.PT101", "Turbine 1 lube oil pressure", "bar", { loLoLimit: 1.2, loLimit: 1.8 }],
];
for (const [tagName, tagDescription, engineeringUnit, limits] of tags)
  await publish("ot.historian.events", "tag.configured", { tagName, tagDescription, engineeringUnit, plantCode: "KV2", configuredAt: at(60 * 24 * 3), ...limits }, { noId: true });

const tagRows = await until(METTE, "/signal-mapping/tags", (r) => r.length >= tags.length, "the tags");
const assetRows = await until(METTE, "/signal-mapping/assets", (r) => r.length >= assets.length, "the assets");
const tag = (name) => tagRows.find((t) => t.tagName === name).tagId;
const asset = (number) => assetRows.find((a) => a.assetNumber === number).assetId;

// 2b. The historian reports a value of each tag every 15 minutes for the last 24 hours (96 per tag). Each curve has a
//     daily swing and a little noise, and it shows the excursions the alarms below report, at the same times.
await until(JONAS, "/measurements/tag-series", (r) => r.length >= tags.length, "the tag series");
const QUARTER = 15;
const lastQuarter = Math.floor(now / (QUARTER * 60_000)) * QUARTER * 60_000;
const noise = (i, k) => Math.sin(i * 12.9898 + k * 78.233) * 0.5;  // the same curve on each run
// [base, daily swing, noise, excursions [minutesAgoFrom, minutesAgoTo, value]]
const curves = {
  "KV2.P03.VT301": [3.2, 0.4, 0.3, [[330, 225, 7.5]]],
  "KV2.P03.TT302": [78, 6, 1.5, [[100, 80, 118]]],
  "KV2.P03.PT303": [6.4, 0.3, 0.1, [[210, 160, 4.2]]],
  "KV2.P02.VT201": [0.4, 0.1, 0.05, []],
  "KV2.P02.TT202": [21, 1, 0.3, []],
  "KV2.K01.TT205": [168, 10, 3, [[160, 140, 212]]],
  "KV2.K01.TT299": [21, 0.5, 0.2, [[125, 115, 999]]],
  "KV2.T01.PT101": [2.6, 0.1, 0.05, [[190, 170, 0.9]]],
};
const valueAt = (tagName, k, minutesAgo) => {
  const [base, swing, wobble, excursions] = curves[tagName];
  const hit = excursions.find(([from, to]) => minutesAgo <= from && minutesAgo >= to);
  const sampled = lastQuarter - minutesAgo * 60_000;
  const hourOfDay = new Date(sampled).getUTCHours() + new Date(sampled).getUTCMinutes() / 60;
  const value = hit ? hit[2] : base + swing * Math.sin(((hourOfDay - 6) / 24) * 2 * Math.PI) + wobble * noise(minutesAgo, k);
  return +value.toFixed(2);
};
let values = 0;
// Oldest first, one quarter hour at a time (the tags of one quarter in parallel), and the next quarter only when the
// app has taken in this one, as the historian sends. Since emf-bmh2k.7 TakeInTagValue reads only the series of the
// tag, so values in flight no longer conflict, and TagSeries keeps the value with the newest sample time as the latest
// (TagSeries N20). The wait per quarter stays: it makes the count of values a check that none was lost.
for (let minutesAgo = 24 * 60 - QUARTER; minutesAgo >= 0; minutesAgo -= QUARTER) {
  const sampledAt = new Date(lastQuarter - minutesAgo * 60_000).toISOString();
  await Promise.all(tags.map(([tagName, , engineeringUnit], k) =>
    publish("ot.historian.values", "tag.value", { tagName, value: valueAt(tagName, k, minutesAgo), engineeringUnit, sampledAt }, { quiet: true })));
  values += tags.length;
  await until(JONAS, "/measurements/tag-values", (r) => r.length >= values, `the tag values of ${sampledAt}`);
}

// 3. Mette maps the tags she knows; KV2.K01.TT205 and the spare input stay unmapped.
for (const [t, a, note] of [
  ["KV2.P03.VT301", "10023417", "Sensor on the drive-end bearing of the motor."],
  ["KV2.P03.TT302", "10023417", ""],
  ["KV2.P03.PT303", "10023418", "Discharge side, after the check valve."],
  ["KV2.P02.VT201", "10019876", ""],
  ["KV2.P02.TT202", "10019876", ""],
  ["KV2.T01.PT101", "10017702", ""],
]) await send(METTE, "/signal-mapping/map-tag-to-asset", { tagId: tag(t), assetId: asset(a), note });

// 3b. Six weeks of history on the history tags (history.mjs), with the app's demo clock moved to each step.
const history = await seedHistory({
  publish, send, read, until, clock: demoClock(base, METTE), mette: METTE, jonas: JONAS,
  assets: Object.fromEntries(assetRows.map((a) => [a.assetNumber, a.assetId])),
});

// 4. Mette moves the winding temperature of pump 3 off its asset: the sensor is out for calibration.
await send(METTE, "/signal-mapping/unmap-tag", { tagId: tag("KV2.P03.TT302"), reason: "Sensor out for calibration until Friday." });

// 5. The ERP takes the old pump 2 motor out of service; Sofie removes the link of its vibration tag. The winding
//    temperature tag stays on the old motor, so the tag lists flag it.
await publish("it.erp.assets", "asset.decommissioned", { assetNumber: "10019876", decommissionedOn: at(60 * 24).slice(0, 10) });
await until(SOFIE, "/signal-mapping/assets-for-asset-manager", (r) => r.find((a) => a.assetNumber === "10019876")?.decommissioned === true, "the decommissioning");
await send(SOFIE, "/signal-mapping/unmap-tag-of-decommissioned-asset", { tagId: tag("KV2.P02.VT201"), assetId: asset("10019876"), reason: "Motor replaced on 2026-11-18; the new motor has its own sensor." });

// 6. SCADA raises alarms; condition monitoring reports a finding.
// Each signal is triaged (parked, joined or opened) before the next one comes, as in the plant, where they come minutes
// apart. Two signals on one tag in the same instant can leave one untriaged (emf-37gux).
let signals = history.signals;
const triaged = async () => {
  signals += 1;
  await until(JONAS, "/maintenance/signals", (r) => r.length >= signals && r.every((x) => x.outcome !== "waiting for triage"), "the triage");
};
const alarm = async (otEventId, tagName, condition, priority, measuredValue, unit, limitValue, alarmText, minutesAgo) => {
  await publish("ot.scada.alarms", "alarm.raised", { otEventId, tagName, condition, priority, measuredValue, unit, limitValue, alarmText, raisedAt: at(minutesAgo) });
  await triaged();
};
await alarm("SCADA-KV2-884120", "KV2.P03.VT301", "HI", 2, 7.4, "mm/s", 7.1, "DH pump 3 motor vibration high", 300);
await alarm("SCADA-KV2-884188", "KV2.P03.VT301", "HI", 2, 7.6, "mm/s", 7.1, "DH pump 3 motor vibration high", 240);
await alarm("SCADA-KV2-884201", "KV2.P03.PT303", "LO", 3, 4.2, "bar", 5.0, "DH pump 3 discharge pressure low", 200);
await alarm("SCADA-KV2-884230", "KV2.T01.PT101", "LOLO", 1, 0.9, "bar", 1.2, "Turbine 1 lube oil pressure very low", 180);
await alarm("SCADA-KV2-884260", "KV2.K01.TT205", "HI", 2, 212, "°C", 195, "Boiler 1 flue gas temperature high", 150);
await alarm("SCADA-KV2-884301", "KV2.K01.TT299", "HI", 4, 999, "°C", 150, "Boiler 1 spare input over range", 120);
await alarm("SCADA-KV2-884333", "KV2.P03.TT302", "HI", 2, 118, "°C", 110, "DH pump 3 motor winding temperature high", 90);
await publish("ot.cm.events", "finding.reported", {
  cmFindingId: "CM-2026-1187", tagName: "KV2.P03.VT301", diagnosisCode: "BRG-OUTER-RACE",
  diagnosis: "Outer race defect on the drive-end bearing", severityZone: "C", recommendation: "Replace the bearing within 4 weeks.",
  analyst: "K. Dahl", reportedAt: at(100),
});
await triaged();
await publish("ot.scada.alarms", "alarm.returned-to-normal", { otEventId: "SCADA-KV2-884201", tagName: "KV2.P03.PT303", condition: "LO", measuredValue: 5.6, unit: "bar", returnedAt: at(150) });

// 7. The parked signals: Mette dismisses the spare input; Jonas retries the flue gas alarm after Mette maps the tag.
const parked = await until(METTE, "/maintenance/parked-signals", (r) => r.length >= 3, "the parked signals");
const parkedOf = (tagName) => parked.find((p) => p.tagName === tagName).signalId;
await send(METTE, "/maintenance/dismiss-parked-signal", { signalId: parkedOf("KV2.K01.TT299"), reason: "Spare input with no sensor wired; the alarm is noise." });
await send(METTE, "/signal-mapping/map-tag-to-asset", { tagId: tag("KV2.K01.TT205"), assetId: asset("10017740"), note: "" });
await sleep(1500);
await send(JONAS, "/maintenance/retry-parked-signal-as-planner", { signalId: parkedOf("KV2.K01.TT205") });

// 8. The ERP answers: a work order for the pump 3 vibration request, a decline for the lube oil request; the
//    discharge pressure request gets a work order that is closed already. The flue gas alarm of boiler 1 goes back to
//    normal while its request waits for the ERP.
// Five requests: the two vibration alarms share one, the bearing finding has its own (another problem code), and the
// retried flue gas alarm opens one after Mette maps its tag. Wait for that last one by its tag.
// Only the requests of this morning's tags: the history requests have tags of their own.
const morningTags = new Set(tags.map(([tagName]) => tagName));
const requests = await until(JONAS, "/maintenance/work-request-rows", (r) => r.filter((w) => morningTags.has(w.tagName)).length >= 5 && r.some((w) => w.tagName === "KV2.K01.TT205"), "the work requests")
  .then((r) => r.filter((w) => morningTags.has(w.tagName)));
const req = (tagName) => requests.find((w) => w.tagName === tagName).workRequestId;
await publish("it.erp.workorders", "workorder.created", { workRequestId: req("KV2.P03.VT301"), workOrderNumber: "4000187233", plannerGroup: "MEC", createdAt: at(200) });
await publish("it.erp.workorders", "workorder.created", { workRequestId: req("KV2.P03.PT303"), workOrderNumber: "4000187240", plannerGroup: "MEC", createdAt: at(190) });
await publish("it.erp.workorders", "workorder.closed", { workRequestId: req("KV2.P03.PT303"), workOrderNumber: "4000187240", closingText: "Suction strainer cleaned; pressure back to 5.6 bar.", closedAt: at(30) });
await publish("it.erp.workorders", "workorder.request-declined", { workRequestId: req("KV2.T01.PT101"), reasonCode: "FL-BLOCKED", reasonText: "Functional location KV2-TUR-T01-LO is blocked for the turbine overhaul.", declinedAt: at(170) });
await publish("ot.scada.alarms", "alarm.returned-to-normal", { otEventId: "SCADA-KV2-884260", tagName: "KV2.K01.TT205", condition: "HI", measuredValue: 182, unit: "°C", returnedAt: at(20) });

// 9. The alarm map (AssetAlarmStatus, emf-bmh2k.3): each pin colour once. Pump 3 motor and turbine 1 have an active
//    alarm (the turbine request was declined, but its alarm did not return to normal); boiler 1 has an open request
//    and no active alarm; the pump 3 discharge side is normal (its alarm returned, its work order is closed).
const expectedStatus = { "10023417": "open alarm", "10017702": "open alarm", "10017740": "open work request", "10023418": "normal" };
const statusRows = await until(JONAS, "/maintenance/asset-alarm-status",
  (r) => Object.entries(expectedStatus).every(([number, status]) => r.find((a) => a.assetNumber === number)?.alarmStatus === status),
  "the alarm status of each asset");
await until(METTE, "/maintenance/asset-alarm-status-for-engineer", (r) => r.length === statusRows.length, "the engineer's alarm map");

/// 10. The trend draws the limit lines from its own points (TagValues follows its series by seriesId). The low limits
//     the historian leaves out still arrive as 0, not empty (factory bug emf-a4ejj), so only the high limits are checked.
const vibration = (await read(JONAS, "/measurements/tag-series")).find((s) => s.tagName === "KV2.P03.VT301");
const points = await until(JONAS, `/measurements/tag-values?seriesId=${vibration.seriesId}`,
  (r) => r.length >= 96 && r.every((p) => p.hiLimit === 7.1 && p.hiHiLimit === 9), "the limits on the trend");

await sleep(2000);
const ids = { tags: Object.fromEntries(tagRows.map((t) => [t.tagName, t.tagId])), assets: Object.fromEntries(assetRows.map((a) => [a.assetNumber, a.assetId])) };
if (idsFile) writeFileSync(idsFile, JSON.stringify(ids, null, 2) + "\n");
const series = await until(JONAS, "/measurements/tag-series", (r) => r.filter((x) => x.latestValue !== null).length >= tags.length, "the latest values");
console.log(`seeded: ${plants.length} plants, ${assets.length} assets, ${tags.length} tags, ${values} tag values (${series.length} series), 7 alarms, 1 finding, 2 returns to normal, ${requests.length} work requests this morning and ${history.requests} over six weeks, ${statusRows.length} assets on the alarm map (${Object.values(expectedStatus).join(", ")}), ${points.length} trend points with limits`);
