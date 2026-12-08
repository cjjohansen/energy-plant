#!/usr/bin/env node
// Phase 9 of the energy IT/OT course run (emf-zh56e.12): the main flows end to end against a live Strandvig app.
//
// The data comes in the two ways it comes in production: the foreign systems (ERP, historian, SCADA, condition
// monitoring) publish on the RabbitMQ exchanges of strandvig.kairos.bindings.yml, and Mette (control engineer), Jonas
// (planner) and Sofie (asset manager) act in the web (Playwright) or send commands to the API with the development
// headers. Every step records pass or fail in results.json; the web steps also take a screenshot.
//
// One test shortcut: the send-again, third-send and give-up automations wake one hour after the last send. The script
// moves the due time of those scheduled wake-ups (Wolverine's durable inbox in Postgres) to now, so the hour passes in
// seconds. Nothing else is written to the database. Run it only on your own, empty database, never on the demo one.
//
// Usage: node phase-9-flows.mjs --app <url> --web <vite url> --rabbit <management url> --pg <podman container>
//                                --out <dir> --playwright <dir with node_modules/playwright>
// Exit: 0 every step passed, 1 a step failed, 2 cannot run.
import { mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback; };
const APP = opt("--app", "http://localhost:15082").replace(/\/$/, "");
const WEB = opt("--web", "http://localhost:15175").replace(/\/$/, "");
const rabbit = new URL(opt("--rabbit", "http://kairos:kairos@localhost:15676"));
const PG = opt("--pg", "rover-zh56e12-pg");
const OUT = path.resolve(opt("--out", "flows"));
const PW = opt("--playwright", null);
mkdirSync(path.join(OUT, "shots"), { recursive: true });

let chromium;
try {
  const req = createRequire(path.join(PW ?? process.cwd(), "package.json"));
  ({ chromium } = req("playwright"));
} catch (e) {
  console.error(`cannot run: no playwright (${e.message})`);
  process.exit(2);
}

// ---------------------------------------------------------------------------------------------------------------
// People, broker, API

const personId = (key) => {
  const h = createHash("sha256").update(`kairos-seed:${key}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const METTE = { key: "mette", name: "Mette (control engineer)", id: personId("mette"), roles: ["ot-engineer"] };
const JONAS = { key: "jonas", name: "Jonas (planner)", id: personId("jonas"), roles: ["maintenance-planner"] };
const SOFIE = { key: "sofie", name: "Sofie (asset manager)", id: personId("sofie"), roles: ["asset-manager"] };
const BROKER = { name: "foreign system (RabbitMQ)" };
const TEST = { name: "test clock" };
const THEAPP = { name: "the app, seen on the broker" };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const now = Date.now();
const at = (minutesAgo) => new Date(now - minutesAgo * 60_000).toISOString();
const rabbitAuth = "Basic " + Buffer.from(`${decodeURIComponent(rabbit.username)}:${decodeURIComponent(rabbit.password)}`).toString("base64");

async function rabbitApi(method, p, body) {
  const res = await fetch(`${rabbit.origin}/api${p}`, {
    method, headers: { "Content-Type": "application/json", Authorization: rabbitAuth }, body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

async function publish(exchange, routingKey, payload) {
  const r = await rabbitApi("POST", `/exchanges/%2F/${encodeURIComponent(exchange)}/publish`, {
    properties: { content_type: "application/json", message_id: crypto.randomUUID() },
    routing_key: routingKey, payload: JSON.stringify(payload), payload_encoding: "string",
  });
  if (r.status !== 200 || r.body?.routed !== true) throw new Error(`publish ${exchange} ${routingKey}: ${r.status} ${JSON.stringify(r.body)}`);
}

/** A queue of our own on the exchange the app publishes WorkOrderRequested to: it stands in for the ERP's queue. */
const PROBE = "phase9.erp-probe";
async function bindProbe() {
  await rabbitApi("PUT", `/queues/%2F/${PROBE}`, { durable: false, auto_delete: false });
  const r = await rabbitApi("POST", `/bindings/%2F/e/dmz.maintenance.requests/q/${PROBE}`, { routing_key: "#" });
  return r.status < 300 ? "probe queue bound" : `probe queue not bound: ${r.status} ${JSON.stringify(r.body)}`;
}
/** The WorkOrderRequested messages that reached the probe since the last call (taken off the queue). */
async function probeMessages() {
  const r = await rabbitApi("POST", `/queues/%2F/${PROBE}/get`, { count: 100, ackmode: "ack_requeue_false", encoding: "auto" });
  // No queue (the exchange does not exist, so the probe was never bound): no messages.
  if (!Array.isArray(r.body)) return [];
  return r.body.map((m) => { const p = JSON.parse(m.payload); return p.message ?? p; });
}

async function call(who, method, p, body) {
  const res = await fetch(APP + p, {
    method,
    headers: {
      "Content-Type": "application/json", "X-Dev-User": who.id, "X-Dev-Roles": who.roles.join(","),
      ...(method === "POST" ? { "Idempotency-Key": crypto.randomUUID() } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = text; }
  return { status: res.status, body: json };
}
const read = async (who, p) => { const r = await call(who, "GET", p); if (r.status !== 200) throw new Error(`GET ${p} ${r.status}`); return r.body; };

/** Wait until a view as a person satisfies the test (the projections are asynchronous). Returns the rows, or null. */
async function until(who, p, test, ms = 20_000) {
  const end = Date.now() + ms;
  let rows;
  while (Date.now() < end) {
    rows = await read(who, p);
    if (test(rows)) return rows;
    await sleep(250);
  }
  return null;
}

// ---------------------------------------------------------------------------------------------------------------
// Results

const results = [];
let flow = "";
function record(step, who, via, expected, pass, actual, shot = null) {
  results.push({ flow, step, who: who.name, via, expected, pass: !!pass, actual, shot });
  console.log(`${pass ? "PASS" : "FAIL"} [${flow}] ${step} - ${actual}`);
}
/** Runs one step; an exception is a failed step, and the flows go on. */
async function step(name, who, via, expected, fn) {
  try {
    const r = await fn();
    record(name, who, via, expected, r.pass, r.actual, r.shot ?? null);
    return r;
  } catch (e) {
    record(name, who, via, expected, false, `error: ${e.message.split("\n")[0]}`);
    return { pass: false };
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Test clock: the scheduled wake-ups of an automation come due now

function psql(sql) {
  return execFileSync("podman", ["exec", PG, "psql", "-U", "kairos", "-d", "strandvigintegration", "-tAc", sql], { encoding: "utf8" }).trim();
}
/** Moves the due time of the scheduled wake-ups of one type to now; returns how many it moved. */
function comeDue(messageType, id) {
  const out = psql(
    `with moved as (update wolverine.wolverine_incoming_envelopes set execution_time = now() at time zone 'utc' - interval '1 second' ` +
    `where status = 'Scheduled' and message_type like '%${messageType}%' and position(convert_to('${id}', 'UTF8') in body) > 0 returning 1) select count(*) from moved`);
  return Number(out.split("\n").pop());
}

// ---------------------------------------------------------------------------------------------------------------
// Web

let browser;
const pages = {};
async function pageAs(who) {
  if (pages[who.key]) return pages[who.key];
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await context.addInitScript(([key, value]) => window.localStorage.setItem(key, value),
    ["strandvig-integration.user", JSON.stringify({ id: who.id, roles: who.roles })]);
  context.setDefaultTimeout(10_000);
  const page = await context.newPage();
  pages[who.key] = page;
  return page;
}
async function open(who, route) {
  const page = await pageAs(who);
  // Not "networkidle": the live-view hub keeps a connection open, so the page is never idle.
  await page.goto(WEB + route, { waitUntil: "load" });
  await page.locator("main").first().waitFor().catch(() => {});
  await page.waitForTimeout(1200);
  return page;
}
let shotNo = 0;
async function shot(page, name) {
  shotNo += 1;
  const file = `shots/${String(shotNo).padStart(2, "0")}-${name}.png`;
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, file), fullPage: true });
  return file;
}
/** A row of a list: a table row (DataTable) or a card (ListCard). */
const rowOf = (page, text) => page.locator('tr, [data-slot="list-card"]', { hasText: text }).first();
/** Clicks a one-click task on a row and confirms it in its dialog (TaskButton with a confirmation). */
async function confirmRow(page, rowText, verb) {
  await rowOf(page, rowText).getByRole("button", { name: verb, exact: true }).click();
  const dialog = page.getByRole("alertdialog");
  await dialog.waitFor();
  const s = await shot(page, `confirm-${verb.toLowerCase()}-${rowText.replace(/W+/g, "-")}`);
  await dialog.getByRole("button", { name: verb, exact: true }).click();
  return s;
}
/** Picks an option in an EntityPicker of the open drawer. */
async function pick(page, label, optionText) {
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: new RegExp(`(Choose one: |Change )${label}`) }).click();
  await dialog.getByRole("combobox", { name: "Search" }).fill(optionText);
  await dialog.getByRole("option", { name: new RegExp(optionText) }).first().click();
}
/** The text of the toast or the drawer's alert after a submit. */
async function outcomeText(page) {
  const done = page.getByRole("status").filter({ hasText: "done" });
  const alert = page.getByRole("dialog").getByRole("alert");
  await Promise.race([done.first().waitFor({ timeout: 8000 }), alert.first().waitFor({ timeout: 8000 })]).catch(() => {});
  if (await alert.count()) return `alert: ${(await alert.first().innerText()).trim()}`;
  if (await done.count()) return `toast: ${(await done.first().innerText()).trim()}`;
  return "no toast and no alert";
}

// ---------------------------------------------------------------------------------------------------------------
// The flows

const ASSETS = [
  ["10023417", "DH pump 3 motor", "KV2-FJV-P03-M", "MOTOR", "KV2", "2019-04-02"],
  ["10023418", "DH pump 3", "KV2-FJV-P03", "PUMP", "KV2", "2019-04-02"],
  ["10019876", "DH pump 2 motor (2011)", "KV2-FJV-P02-M", "MOTOR", "KV2", "2011-09-14"],
  ["10031002", "DH pump 2 motor (2026)", "KV2-FJV-P02-M", "MOTOR", "KV2", "2026-11-18"],
  ["10017740", "Boiler 1 flue gas fan", "KV2-K01-FGF", "FAN", "KV2", "2008-06-30"],
  ["10017702", "Turbine 1 lube oil system", "KV2-T01-LO", "SYSTEM", "KV2", "2008-06-30"],
  ["20004410", "Heat exchanger HX1", "SH1-FJV-HX1", "EXCHANGER", "SH1", "2015-03-11"],
];
const TAGS = [
  ["KV2.P03.VT301", "DH pump 3 motor bearing vibration, drive end", "mm/s"],
  ["KV2.P03.PT303", "DH pump 3 discharge pressure", "bar"],
  ["KV2.P02.VT201", "DH pump 2 motor bearing vibration, drive end", "mm/s"],
  ["KV2.K01.TT205", "Boiler 1 flue gas temperature after economiser", "°C"],
  ["KV2.K01.TT299", "Boiler 1 spare temperature input", "°C"],
  ["KV2.T01.PT101", "Turbine 1 lube oil pressure", "bar"],
  ["KV2.T01.TT110", "Turbine 1 lube oil temperature", "°C"],
];
let tagIds = {}, assetIds = {};
const tag = (n) => tagIds[n];
const asset = (n) => assetIds[n];
const tagRow = async (who, name) => (await read(who, "/signal-mapping/tags")).find((t) => t.tagName === name);
const signalsOf = async (tagName) => (await read(JONAS, "/maintenance/signals")).filter((s) => s.tagName === tagName);
const requestsOf = async (tagName) => (await read(JONAS, "/maintenance/work-request-rows")).filter((w) => w.tagName === tagName);
const refusal = (r) => (typeof r.body === "object" && r.body ? (r.body.error ?? r.body.title ?? JSON.stringify(r.body)) : String(r.body));

async function alarm(otEventId, tagName, condition, priority, measuredValue, unit, limitValue, alarmText, minutesAgo) {
  await publish("ot.scada.alarms", "alarm.raised", { otEventId, tagName, condition, priority, measuredValue, unit, limitValue, alarmText, raisedAt: at(minutesAgo) });
}
const triaged = (tagName, count) => until(JONAS, "/maintenance/signals",
  (r) => r.filter((s) => s.tagName === tagName).length >= count && r.every((s) => s.outcome !== "waiting for triage"));

let probeState = "";
async function main() {
  browser = await chromium.launch();

  // ---- Setup: the ERP registers the assets; the historian configures the tags.
  flow = "0. Setup";
  await step("ERP publishes 7 assets, historian publishes 7 tags", BROKER, "broker", "the Tags and Assets views list them all", async () => {
    for (const [assetNumber, assetName, functionalLocation, assetClass, plantCode, registeredOn] of ASSETS)
      await publish("it.erp.assets", "asset.registered", { assetNumber, assetName, functionalLocation, assetClass, plantCode, registeredOn });
    for (const [tagName, tagDescription, engineeringUnit] of TAGS)
      await publish("ot.historian.events", "tag.configured", { tagName, tagDescription, engineeringUnit, plantCode: "KV2", configuredAt: at(60 * 24 * 3) });
    const t = await until(METTE, "/signal-mapping/tags", (r) => r.length >= TAGS.length);
    const a = await until(METTE, "/signal-mapping/assets", (r) => r.length >= ASSETS.length);
    if (t) tagIds = Object.fromEntries(t.map((x) => [x.tagName, x.tagId]));
    if (a) assetIds = Object.fromEntries(a.map((x) => [x.assetNumber, x.assetId]));
    probeState = await bindProbe();
    return { pass: t && a, actual: `${t?.length ?? 0} tags, ${a?.length ?? 0} assets` };
  });

  // ---- A. Tag mapping
  flow = "A. Tag mapping";
  await step("Tags to map lists every new tag", METTE, "web", "7 tags on Tags to map, each with a Map button", async () => {
    const page = await open(METTE, "/tags/to-map");
    await rowOf(page, "KV2.P03.VT301").waitFor({ timeout: 10_000 });
    const n = await page.getByRole("button", { name: "Map", exact: true }).count();
    return { pass: n >= 7, actual: `${n} Map buttons`, shot: await shot(page, "mette-tags-to-map") };
  });
  await step("Map KV2.P03.VT301 to asset 10023417 in the drawer", METTE, "web", "toast 'Map: done.'; the tag shows asset 10023417", async () => {
    const page = await open(METTE, "/tags/to-map");
    await rowOf(page, "KV2.P03.VT301").getByRole("button", { name: "Map", exact: true }).click();
    await pick(page, "Asset id", "10023417");
    await page.getByRole("dialog").getByLabel("Note").fill("Sensor on the drive-end bearing of the motor.");
    const s = await shot(page, "mette-map-drawer");
    await page.getByRole("dialog").getByRole("button", { name: "Map", exact: true }).click();
    const o = await outcomeText(page);
    const t = await until(METTE, "/signal-mapping/tags", (r) => r.find((x) => x.tagName === "KV2.P03.VT301")?.assetNumber === "10023417");
    return { pass: o.startsWith("toast") && t, actual: `${o}; view assetNumber ${t ? "10023417" : "not set"}`, shot: s };
  });
  await step("Map four more tags (PT303, VT201, PT101, TT110)", METTE, "api", "201 each", async () => {
    const codes = [];
    for (const [t, a] of [["KV2.P03.PT303", "10023418"], ["KV2.P02.VT201", "10019876"], ["KV2.T01.PT101", "10017702"], ["KV2.T01.TT110", "10017702"]])
      codes.push((await call(METTE, "POST", "/signal-mapping/map-tag-to-asset", { tagId: tag(t), assetId: asset(a) })).status);
    await until(METTE, "/signal-mapping/tags", (r) => r.filter((x) => x.mapped).length >= 5);
    return { pass: codes.every((c) => c === 201), actual: codes.join(", ") };
  });
  await step("Map KV2.K01.TT205 to an asset of another plant (SH1)", METTE, "web", "refused in the drawer: the tag and the asset belong to different plants", async () => {
    const page = await open(METTE, "/tags/to-map");
    await rowOf(page, "KV2.K01.TT205").getByRole("button", { name: "Map", exact: true }).click();
    await pick(page, "Asset id", "20004410");
    await page.getByRole("dialog").getByRole("button", { name: "Map", exact: true }).click();
    const o = await outcomeText(page);
    const s = await shot(page, "mette-map-refused-other-plant");
    await page.keyboard.press("Escape");
    return { pass: o.includes("different plants"), actual: o, shot: s };
  });
  await step("Map a tag to the same asset again", METTE, "api", "refused AlreadyMappedToThisAsset", async () => {
    const r = await call(METTE, "POST", "/signal-mapping/map-tag-to-asset", { tagId: tag("KV2.P03.VT301"), assetId: asset("10023417") });
    return { pass: r.status >= 400 && r.status < 500 && JSON.stringify(r.body).includes("AlreadyMapped"), actual: `${r.status} ${refusal(r)}` };
  });
  await step("Unmap KV2.T01.PT101 from the Tags list with a reason", METTE, "web", "toast 'Unmap: done.'; the web goes to Tags to map, which lists the tag", async () => {
    const page = await open(METTE, "/tags");
    await rowOf(page, "KV2.T01.PT101").getByRole("button", { name: "Unmap", exact: true }).click();
    await page.getByRole("dialog").getByLabel("Reason").fill("Transmitter replaced; mapping checked again after commissioning.");
    await page.getByRole("dialog").getByRole("button", { name: "Unmap", exact: true }).click();
    const o = await outcomeText(page);
    await page.waitForURL(/\/tags\/to-map$/, { timeout: 8000 }).catch(() => {});
    const onToMap = page.url().endsWith("/tags/to-map");
    const listed = await rowOf(page, "KV2.T01.PT101").waitFor({ timeout: 8000 }).then(() => true, () => false);
    return { pass: o.startsWith("toast") && onToMap && listed, actual: `${o}; url ${new URL(page.url()).pathname}; tag listed: ${listed}`, shot: await shot(page, "mette-after-unmap") };
  });
  await step("Map KV2.T01.PT101 again to the asset it had before the unmap", METTE, "api", "201: the unmap ended the old link", async () => {
    const r = await call(METTE, "POST", "/signal-mapping/map-tag-to-asset", { tagId: tag("KV2.T01.PT101"), assetId: asset("10017702") });
    await until(METTE, "/signal-mapping/tags", (rows) => rows.find((x) => x.tagName === "KV2.T01.PT101")?.assetNumber === "10017702");
    return { pass: r.status === 201, actual: `${r.status} ${r.status === 201 ? "" : refusal(r)}` };
  });
  await step("The planner tries to map a tag", JONAS, "api", "403: mapping is the control engineer's task", async () => {
    const r = await call(JONAS, "POST", "/signal-mapping/map-tag-to-asset", { tagId: tag("KV2.K01.TT205"), assetId: asset("10017740") });
    return { pass: r.status === 403, actual: String(r.status) };
  });
  await step("The asset manager tries to map a tag", SOFIE, "api", "403", async () => {
    const r = await call(SOFIE, "POST", "/signal-mapping/map-tag-to-asset", { tagId: tag("KV2.K01.TT205"), assetId: asset("10017740") });
    return { pass: r.status === 403, actual: String(r.status) };
  });
  await step("ERP takes asset 10019876 (old pump 2 motor) out of service", BROKER, "broker", "the asset manager's asset list shows it decommissioned", async () => {
    await publish("it.erp.assets", "asset.decommissioned", { assetNumber: "10019876", decommissionedOn: at(60 * 24).slice(0, 10) });
    const r = await until(SOFIE, "/signal-mapping/assets-for-asset-manager", (rows) => rows.find((a) => a.assetNumber === "10019876")?.decommissioned === true);
    return { pass: !!r, actual: r ? "decommissioned: true" : "not decommissioned" };
  });
  await step("Map a tag to the decommissioned asset", METTE, "api", "refused AssetIsDecommissioned", async () => {
    const r = await call(METTE, "POST", "/signal-mapping/map-tag-to-asset", { tagId: tag("KV2.K01.TT299"), assetId: asset("10019876") });
    return { pass: r.status >= 400 && r.status < 500 && JSON.stringify(r.body).includes("Decommissioned"), actual: `${r.status} ${refusal(r)}` };
  });
  await step("Sofie's Tags list offers Unmap on mapped tags", SOFIE, "web", "an Unmap button on KV2.P02.VT201 (asset out of service); Tessera offers it on every mapped tag, so KV2.P03.VT301 has one too and the server refuses it (later step)", async () => {
    const page = await open(SOFIE, "/tags");
    await rowOf(page, "KV2.P02.VT201").waitFor({ timeout: 10_000 });
    const onOld = await rowOf(page, "KV2.P02.VT201").getByRole("button", { name: "Unmap", exact: true }).count();
    const onLive = await rowOf(page, "KV2.P03.VT301").getByRole("button", { name: "Unmap", exact: true }).count();
    return { pass: onOld === 1, actual: `VT201: ${onOld} Unmap button, VT301: ${onLive}`, shot: await shot(page, "sofie-tags") };
  });
  await step("Sofie removes the mapping of KV2.P02.VT201 with a reason", SOFIE, "web", "toast 'Unmap: done.'; the tag has no asset; the change list names the removal", async () => {
    const page = await open(SOFIE, "/tags");
    await rowOf(page, "KV2.P02.VT201").getByRole("button", { name: "Unmap", exact: true }).click();
    await page.getByRole("dialog").getByLabel("Reason").fill("Motor replaced on 2026-11-18; the new motor has its own sensor.");
    await page.getByRole("dialog").getByRole("button", { name: "Unmap", exact: true }).click();
    const o = await outcomeText(page);
    const t = await until(SOFIE, "/signal-mapping/tags-for-asset-manager", (r) => { const x = r.find((y) => y.tagName === "KV2.P02.VT201"); return x && x.mapped === false; });
    const changes = await read(SOFIE, "/signal-mapping/tag-mapping-changes");
    const c = changes.filter((x) => JSON.stringify(x).includes("KV2.P02.VT201"));
    await page.reload({ waitUntil: "load" }); await page.waitForTimeout(1500);
    return { pass: o.startsWith("toast") && t && c.length > 0, actual: `${o}; tag unmapped: ${!!t}; ${c.length} change rows for the tag`, shot: await shot(page, "sofie-after-unmap") };
  });
  await step("Sofie tries to unmap a tag of an asset in service", SOFIE, "api", "refused AssetInService", async () => {
    const r = await call(SOFIE, "POST", "/signal-mapping/unmap-tag-of-decommissioned-asset", { tagId: tag("KV2.P03.VT301"), assetId: asset("10023417"), reason: "test" });
    return { pass: r.status >= 400 && r.status < 500 && JSON.stringify(r.body).includes("AssetInService"), actual: `${r.status} ${refusal(r)}` };
  });
  await step("The app publishes TagMapped and TagMappingRemoved for the DMZ on dmz.signal-mapping.events", THEAPP, "broker", "the exchange the bindings file names exists on the broker", async () => {
    const r = await rabbitApi("GET", "/exchanges/%2F/dmz.signal-mapping.events");
    return { pass: r.status === 200, actual: r.status === 200 ? `exchange ${r.body.name}, type ${r.body.type}` : String(r.status) };
  });

  // ---- B. Alarm to work request
  flow = "B. Alarm to work request";
  const R1 = {};
  await step("SCADA raises an alarm on KV2.P03.VT301 (mapped)", BROKER, "broker", "the signal opens a work request, status 'waiting for the ERP', attempt 1 (the broker message has its own step)", async () => {
    await probeMessages();
    await alarm("SCADA-KV2-884120", "KV2.P03.VT301", "HI", 2, 7.4, "mm/s", 7.1, "DH pump 3 motor vibration high", 300);
    await triaged("KV2.P03.VT301", 1);
    const [s] = await signalsOf("KV2.P03.VT301");
    const w = await until(JONAS, "/maintenance/work-request-rows", (r) => r.some((x) => x.tagName === "KV2.P03.VT301"));
    const row = w?.find((x) => x.tagName === "KV2.P03.VT301");
    Object.assign(R1, row ?? {});
    await sleep(1000);
    const msgs = await probeMessages();
    const m = msgs.find((x) => x.workRequestId === row?.workRequestId);
    R1.probe = { count: msgs.length, attempt: m?.attempt };
    return { pass: s?.outcome === "opened a work request" && row?.status === "waiting for the ERP" && row?.attempt === 1,
      actual: `signal: ${s?.outcome}; request: ${row?.status}, attempt ${row?.attempt}; ERP queue: ${msgs.length} message(s), attempt ${m?.attempt ?? "none"}` };
  });
  await step("The app publishes WorkOrderRequested (attempt 1) for the ERP on dmz.maintenance.requests", THEAPP, "broker", "one message on a queue bound to the exchange", async () => {
    return { pass: R1.probe?.attempt === 1, actual: `${probeState}; ${R1.probe?.count ?? 0} message(s) on the probe queue` };
  });
  await step("SCADA raises the same alarm again (chattering)", BROKER, "broker", "the signal joins the open request; occurrences 2; no new request", async () => {
    await alarm("SCADA-KV2-884188", "KV2.P03.VT301", "HI", 2, 7.6, "mm/s", 7.1, "DH pump 3 motor vibration high", 240);
    await triaged("KV2.P03.VT301", 2);
    const s = await signalsOf("KV2.P03.VT301");
    const w = await until(JONAS, "/maintenance/work-request-rows", (r) => r.find((x) => x.workRequestId === R1.workRequestId)?.occurrences === 2, 8000);
    const reqs = await requestsOf("KV2.P03.VT301");
    const msgs = await probeMessages();
    const joined = s.filter((x) => x.outcome === "joined an open work request").length;
    return { pass: joined === 1 && !!w && reqs.length === 1, actual: `${joined} joined signal; occurrences ${reqs[0]?.occurrences}; ${reqs.length} request(s); ${msgs.length} new message(s)` };
  });

  // ---- C. Return to normal (on the open request of flow B), then the request goes on as before.
  flow = "C. Alarm returned to normal";
  await step("SCADA reports the first alarm returned to normal", BROKER, "broker", "the signal and the request show the return time and value; status, attempt and occurrences do not change", async () => {
    const before = (await requestsOf("KV2.P03.VT301"))[0];
    await publish("ot.scada.alarms", "alarm.returned-to-normal", { otEventId: "SCADA-KV2-884120", tagName: "KV2.P03.VT301", condition: "HI", measuredValue: 5.9, unit: "mm/s", returnedAt: at(200) });
    const w = await until(JONAS, "/maintenance/work-request-rows", (r) => r.find((x) => x.workRequestId === R1.workRequestId)?.returnedToNormalAt);
    const after = w?.find((x) => x.workRequestId === R1.workRequestId);
    const sig = (await signalsOf("KV2.P03.VT301")).find((x) => x.outcome === "opened a work request");
    const detail = sig ? await read(JONAS, `/maintenance/signal-detail/${sig.signalId}`) : null;
    const d = Array.isArray(detail) ? detail[0] : detail;
    const msgs = await probeMessages();
    const same = after && before && after.status === before.status && after.attempt === before.attempt && after.occurrences === before.occurrences;
    return { pass: !!after?.returnedToNormalAt && !!d?.returnedToNormalAt && same,
      actual: `request returnedToNormalAt ${after?.returnedToNormalAt ?? "null"}; signal returnedToNormalValue ${d?.returnedToNormalValue ?? "null"}; status '${after?.status}', attempt ${after?.attempt}, occurrences ${after?.occurrences} (before: '${before?.status}', ${before?.attempt}, ${before?.occurrences}); ${msgs.length} message(s)` };
  });
  await step("SCADA reports a return to normal for an alarm the app never saw", BROKER, "broker", "ignored: no signal and no request changes", async () => {
    const before = JSON.stringify(await read(JONAS, "/maintenance/work-request-rows"));
    await publish("ot.scada.alarms", "alarm.returned-to-normal", { otEventId: "SCADA-KV2-000001", tagName: "KV2.P03.VT301", condition: "HI", measuredValue: 1.0, unit: "mm/s", returnedAt: at(100) });
    await sleep(2500);
    const after = JSON.stringify(await read(JONAS, "/maintenance/work-request-rows"));
    return { pass: before === after, actual: before === after ? "work request rows unchanged" : "work request rows changed" };
  });
  await step("Jonas sees the return to normal as information on Work requests and Signals", JONAS, "web", "a 'returned to normal' value on the row; the status stays 'waiting for the ERP'", async () => {
    const page = await open(JONAS, "/work-requests");
    const row = rowOf(page, "KV2.P03.VT301");
    await row.waitFor({ timeout: 10_000 });
    const text = await row.innerText();
    const s = await shot(page, "jonas-work-requests-returned-to-normal");
    const p2 = await open(JONAS, "/signals");
    await rowOf(p2, "KV2.P03.VT301").waitFor({ timeout: 10_000 });
    await shot(p2, "jonas-signals-returned-to-normal");
    const hasStatus = text.includes("waiting for the ERP");
    const hasTime = /\d{1,2}[:.]\d{2}/.test(text.split("waiting for the ERP")[1] ?? "");
    return { pass: hasStatus && hasTime, actual: `row: ${text.replace(/\s+/g, " ").trim()}`, shot: s };
  });

  flow = "B. Alarm to work request";
  const sendStep = async (watch, attempt, label) => step(`No ERP answer within one hour: ${label}`, TEST, "broker", `attempt ${attempt} on the request (the broker message has its own step)`, async () => {
    const moved = comeDue(watch, R1.workRequestId);
    const w = await until(JONAS, "/maintenance/work-request-rows", (r) => r.find((x) => x.workRequestId === R1.workRequestId)?.attempt === attempt, 30_000);
    await sleep(1000);
    const msgs = await probeMessages();
    const row = (await requestsOf("KV2.P03.VT301"))[0];
    return { pass: moved >= 1 && !!w, actual: `${moved} wake-up(s) moved; status '${row?.status}', attempt ${row?.attempt}; ERP queue attempts [${msgs.map((m) => m.attempt).join(",")}]` };
  });
  await sendStep("FirstAnswerWatchWakeUp", 2, "send again");
  await sendStep("SecondAnswerWatchWakeUp", 3, "send a third time");
  await step("No ERP answer within one hour of the third send: give up", TEST, "broker", "status 'no answer from the ERP'; the request is on Needs attention", async () => {
    const moved = comeDue("GiveUpWatchWakeUp", R1.workRequestId);
    const w = await until(JONAS, "/maintenance/work-request-rows", (r) => r.find((x) => x.workRequestId === R1.workRequestId)?.status === "no answer from the ERP", 30_000);
    const failed = await until(JONAS, "/maintenance/failed-work-requests", (r) => r.some((x) => x.workRequestId === R1.workRequestId), 10_000);
    const msgs = await probeMessages();
    return { pass: moved >= 1 && !!w && !!failed, actual: `${moved} wake-up(s) moved; failed: ${!!w}; on failed list: ${!!failed}; ${msgs.length} message(s)` };
  });
  await step("Jonas sees the failed request on Needs attention, with Retry and Withdraw", JONAS, "web", "the row of KV2.P03.VT301 with a Retry and a Withdraw button", async () => {
    const page = await open(JONAS, "/needs-attention");
    const row = rowOf(page, "KV2.P03.VT301");
    await row.waitFor({ timeout: 10_000 });
    const retry = await row.getByRole("button", { name: "Retry", exact: true }).count();
    const withdraw = await row.getByRole("button", { name: "Withdraw", exact: true }).count();
    return { pass: retry === 1 && withdraw === 1, actual: `Retry ${retry}, Withdraw ${withdraw}`, shot: await shot(page, "jonas-needs-attention-failed") };
  });
  await step("The control engineer tries to retry the work request", METTE, "api", "403: retrying a work request is the planner's task", async () => {
    const r = await call(METTE, "POST", "/maintenance/retry-work-request", { workRequestId: R1.workRequestId });
    return { pass: r.status === 403, actual: String(r.status) };
  });
  await step("Jonas retries the failed request", JONAS, "web", "toast 'Retry: done.'; status 'waiting for the ERP', attempt 1", async () => {
    const page = await open(JONAS, "/needs-attention");
    const confirmShot = await confirmRow(page, "KV2.P03.VT301", "Retry");
    const done = await page.getByRole("status").filter({ hasText: "done" }).first().waitFor({ timeout: 8000 }).then(() => true, () => false);
    const w = await until(JONAS, "/maintenance/work-request-rows", (r) => { const x = r.find((y) => y.workRequestId === R1.workRequestId); return x?.status === "waiting for the ERP" && x?.attempt === 1; });
    await sleep(1000);
    const msgs = await probeMessages();
    return { pass: done && !!w, actual: `toast: ${done}; waiting, attempt 1: ${!!w}; ERP queue attempts [${msgs.map((m) => m.attempt).join(",")}]`, shot: confirmShot };
  });
  await step("Jonas retries the same request again", JONAS, "api", "refused WorkRequestNotFailed", async () => {
    const r = await call(JONAS, "POST", "/maintenance/retry-work-request", { workRequestId: R1.workRequestId });
    return { pass: r.status >= 400 && r.status < 500 && JSON.stringify(r.body).includes("NotFailed"), actual: `${r.status} ${refusal(r)}` };
  });
  await step("ERP creates a work order for the request", BROKER, "broker", "status 'work order created', work order number 4000187233", async () => {
    await publish("it.erp.workorders", "workorder.created", { workRequestId: R1.workRequestId, workOrderNumber: "4000187233", plannerGroup: "MEC", createdAt: at(20) });
    const w = await until(JONAS, "/maintenance/work-request-rows", (r) => r.find((x) => x.workRequestId === R1.workRequestId)?.status === "work order created");
    const row = w?.find((x) => x.workRequestId === R1.workRequestId);
    return { pass: row?.workOrderNumber === "4000187233", actual: `status '${row?.status}', work order ${row?.workOrderNumber}` };
  });
  await step("No send again after the work order (the wake-up of the retry finds no row)", TEST, "broker", "attempt stays 1", async () => {
    comeDue("FirstAnswerWatchWakeUp", R1.workRequestId);
    await sleep(4000);
    const row = (await requestsOf("KV2.P03.VT301"))[0];
    const msgs = await probeMessages();
    return { pass: row?.attempt === 1, actual: `attempt ${row?.attempt}; ${msgs.length} message(s)` };
  });
  await step("ERP closes the work order", BROKER, "broker", "status 'closed'", async () => {
    await publish("it.erp.workorders", "workorder.closed", { workRequestId: R1.workRequestId, workOrderNumber: "4000187233", closingText: "Drive-end bearing replaced; vibration 2.1 mm/s.", closedAt: at(5) });
    const w = await until(JONAS, "/maintenance/work-request-rows", (r) => r.find((x) => x.workRequestId === R1.workRequestId)?.status === "closed");
    return { pass: !!w, actual: w ? "status 'closed'" : `status '${(await requestsOf("KV2.P03.VT301"))[0]?.status}'` };
  });
  await step("A new alarm on the tag after the close opens a new request", BROKER, "broker", "a second request for KV2.P03.VT301", async () => {
    await alarm("SCADA-KV2-884400", "KV2.P03.VT301", "HI", 2, 7.3, "mm/s", 7.1, "DH pump 3 motor vibration high", 2);
    await triaged("KV2.P03.VT301", 3);
    const reqs = await until(JONAS, "/maintenance/work-request-rows", (r) => r.filter((x) => x.tagName === "KV2.P03.VT301").length === 2);
    return { pass: !!reqs, actual: `${(await requestsOf("KV2.P03.VT301")).length} request(s) for the tag` };
  });

  // Withdraw: a second request that fails.
  const R2 = {};
  await step("Alarm on KV2.P03.PT303, three sends with no answer", BROKER, "broker", "status 'no answer from the ERP'", async () => {
    await alarm("SCADA-KV2-884201", "KV2.P03.PT303", "LO", 3, 4.2, "bar", 5.0, "DH pump 3 discharge pressure low", 200);
    await triaged("KV2.P03.PT303", 1);
    const w = await until(JONAS, "/maintenance/work-request-rows", (r) => r.some((x) => x.tagName === "KV2.P03.PT303"));
    Object.assign(R2, w?.find((x) => x.tagName === "KV2.P03.PT303") ?? {});
    for (const [watch, attempt] of [["FirstAnswerWatchWakeUp", 2], ["SecondAnswerWatchWakeUp", 3]]) {
      await sleep(500);
      comeDue(watch, R2.workRequestId);
      await until(JONAS, "/maintenance/work-request-rows", (r) => r.find((x) => x.workRequestId === R2.workRequestId)?.attempt === attempt, 30_000);
    }
    await sleep(500);
    comeDue("GiveUpWatchWakeUp", R2.workRequestId);
    const f = await until(JONAS, "/maintenance/work-request-rows", (r) => r.find((x) => x.workRequestId === R2.workRequestId)?.status === "no answer from the ERP", 30_000);
    await probeMessages();
    return { pass: !!f, actual: `status '${(await requestsOf("KV2.P03.PT303"))[0]?.status}'` };
  });
  await step("The control engineer tries to withdraw it", METTE, "api", "403", async () => {
    const r = await call(METTE, "POST", "/maintenance/withdraw-work-request", { workRequestId: R2.workRequestId, reason: "test" });
    return { pass: r.status === 403, actual: String(r.status) };
  });
  await step("Jonas withdraws the failed request with a reason", JONAS, "web", "toast 'Withdraw: done.'; status 'withdrawn'; the row leaves Needs attention", async () => {
    const page = await open(JONAS, "/needs-attention");
    await rowOf(page, "KV2.P03.PT303").getByRole("button", { name: "Withdraw", exact: true }).click();
    await page.getByRole("dialog").getByLabel("Reason").fill("Strainer cleaned by the shift; no work order needed.");
    const s = await shot(page, "jonas-withdraw-drawer");
    await page.getByRole("dialog").getByRole("button", { name: "Withdraw", exact: true }).click();
    const o = await outcomeText(page);
    const w = await until(JONAS, "/maintenance/work-request-rows", (r) => r.find((x) => x.workRequestId === R2.workRequestId)?.status === "withdrawn");
    const gone = await until(JONAS, "/maintenance/failed-work-requests", (r) => !r.some((x) => x.workRequestId === R2.workRequestId), 8000);
    return { pass: o.startsWith("toast") && !!w && !!gone, actual: `${o}; withdrawn: ${!!w}; off the failed list: ${!!gone}`, shot: s };
  });

  // Decline.
  const R3 = {};
  await step("Alarm on KV2.T01.TT110; the ERP declines the request", BROKER, "broker", "status 'declined by the ERP' with the reason; the request is on Needs attention", async () => {
    await alarm("SCADA-KV2-884230", "KV2.T01.TT110", "HIHI", 1, 78, "°C", 70, "Turbine 1 lube oil temperature very high", 180);
    await triaged("KV2.T01.TT110", 1);
    const w = await until(JONAS, "/maintenance/work-request-rows", (r) => r.some((x) => x.tagName === "KV2.T01.TT110"));
    Object.assign(R3, w?.find((x) => x.tagName === "KV2.T01.TT110") ?? {});
    await publish("it.erp.workorders", "workorder.request-declined", { workRequestId: R3.workRequestId, reasonCode: "FL-BLOCKED", reasonText: "Functional location KV2-T01-LO is blocked for the turbine overhaul.", declinedAt: at(170) });
    const d = await until(JONAS, "/maintenance/work-request-rows", (r) => r.find((x) => x.workRequestId === R3.workRequestId)?.status === "declined by the ERP");
    const detail = await read(JONAS, `/maintenance/work-request-detail/${R3.workRequestId}`);
    const dd = Array.isArray(detail) ? detail[0] : detail;
    const failed = await until(JONAS, "/maintenance/failed-work-requests", (r) => r.some((x) => x.workRequestId === R3.workRequestId), 8000);
    return { pass: !!d && !!dd?.declineReason && !!failed, actual: `declined: ${!!d}; reason '${dd?.declineReason}'; on Needs attention: ${!!failed}` };
  });
  await step("Jonas sees the declined request on Needs attention", JONAS, "web", "the row of KV2.T01.TT110 with Retry and Withdraw", async () => {
    const page = await open(JONAS, "/needs-attention");
    const row = rowOf(page, "KV2.T01.TT110");
    await row.waitFor({ timeout: 10_000 });
    const retry = await row.getByRole("button", { name: "Retry", exact: true }).count();
    const withdraw = await row.getByRole("button", { name: "Withdraw", exact: true }).count();
    return { pass: retry === 1 && withdraw === 1, actual: `Retry ${retry}, Withdraw ${withdraw}`, shot: await shot(page, "jonas-needs-attention-declined") };
  });
  await step("Jonas withdraws the declined request", JONAS, "api", "204 or 201; status 'withdrawn'", async () => {
    const r = await call(JONAS, "POST", "/maintenance/withdraw-work-request", { workRequestId: R3.workRequestId, reason: "Wait for the turbine overhaul; the work goes into its package." });
    const w = await until(JONAS, "/maintenance/work-request-rows", (rows) => rows.find((x) => x.workRequestId === R3.workRequestId)?.status === "withdrawn");
    return { pass: (r.status === 201 || r.status === 204) && !!w, actual: `${r.status}; withdrawn: ${!!w}` };
  });

  // ---- D. Parked signal triage
  flow = "D. Parked signal triage";
  let parkedSpare, parkedFlue, parkedVt201;
  await step("SCADA raises an alarm on KV2.K01.TT299 (no asset)", BROKER, "broker", "the signal is parked: the tag has no asset; Mette's Parked signals and Jonas's Needs attention list it", async () => {
    await alarm("SCADA-KV2-884301", "KV2.K01.TT299", "HI", 4, 999, "°C", 150, "Boiler 1 spare input over range", 120);
    await triaged("KV2.K01.TT299", 1);
    const [s] = await signalsOf("KV2.K01.TT299");
    parkedSpare = s?.signalId;
    const p = await until(METTE, "/maintenance/parked-signals", (r) => r.some((x) => x.signalId === parkedSpare));
    const pp = await until(JONAS, "/maintenance/parked-signals-for-planner", (r) => r.some((x) => x.signalId === parkedSpare));
    return { pass: s?.outcome === "parked: the tag has no asset" && !!p && !!pp, actual: `outcome '${s?.outcome}'; Mette's list: ${!!p}; Jonas's list: ${!!pp}` };
  });
  await step("Mette dismisses the spare input signal with a reason", METTE, "web", "toast 'Dismiss: done.'; outcome 'dismissed'; it leaves Parked signals", async () => {
    const page = await open(METTE, "/parked-signals");
    await rowOf(page, "KV2.K01.TT299").getByRole("button", { name: "Dismiss", exact: true }).click();
    await page.getByRole("dialog").getByLabel("Reason").fill("Spare input with no sensor wired; the alarm is noise.");
    const s = await shot(page, "mette-dismiss-drawer");
    await page.getByRole("dialog").getByRole("button", { name: "Dismiss", exact: true }).click();
    const o = await outcomeText(page);
    const gone = await until(METTE, "/maintenance/parked-signals", (r) => !r.some((x) => x.signalId === parkedSpare));
    const [sig] = await signalsOf("KV2.K01.TT299");
    return { pass: o.startsWith("toast") && !!gone && sig?.outcome === "dismissed", actual: `${o}; off the list: ${!!gone}; outcome '${sig?.outcome}'`, shot: s };
  });
  await step("Mette dismisses the same signal again", METTE, "api", "refused SignalNotParked", async () => {
    const r = await call(METTE, "POST", "/maintenance/dismiss-parked-signal", { signalId: parkedSpare, reason: "again" });
    return { pass: r.status >= 400 && r.status < 500 && JSON.stringify(r.body).includes("NotParked"), actual: `${r.status} ${refusal(r)}` };
  });
  await step("SCADA raises the spare input alarm again; Mette retries it while the tag still has no asset", METTE, "web", "toast 'Retry: done.'; triage parks the signal again (outcome 'parked: the tag has no asset'), so it stays on Parked signals", async () => {
    await alarm("SCADA-KV2-884302", "KV2.K01.TT299", "HI", 4, 999, "°C", 150, "Boiler 1 spare input over range", 110);
    await triaged("KV2.K01.TT299", 2);
    const page = await open(METTE, "/parked-signals");
    await confirmRow(page, "KV2.K01.TT299", "Retry");
    const done = await page.getByRole("status").filter({ hasText: "done" }).first().waitFor({ timeout: 8000 }).then(() => true, () => false);
    // The retry takes the row off the list first (SignalRetried); wait for that, then for triage to park it again.
    await until(METTE, "/maintenance/parked-signals", (r) => !r.some((x) => x.tagName === "KV2.K01.TT299"), 8000);
    const again = await until(METTE, "/maintenance/parked-signals", (r) => r.some((x) => x.tagName === "KV2.K01.TT299"), 10_000);
    const s = await signalsOf("KV2.K01.TT299");
    await page.reload({ waitUntil: "load" }); await page.waitForTimeout(1500);
    return { pass: done && !!again, actual: `toast: ${done}; parked again: ${!!again}; outcomes [${s.map((x) => x.outcome).join("; ")}]`, shot: await shot(page, "mette-parked-after-early-retry") };
  });
  await step("SCADA raises an alarm on KV2.K01.TT205 (no asset yet)", BROKER, "broker", "parked", async () => {
    await alarm("SCADA-KV2-884260", "KV2.K01.TT205", "HI", 2, 212, "°C", 195, "Boiler 1 flue gas temperature high", 150);
    await triaged("KV2.K01.TT205", 1);
    const [s] = await signalsOf("KV2.K01.TT205");
    parkedFlue = s?.signalId;
    return { pass: s?.outcome === "parked: the tag has no asset", actual: `outcome '${s?.outcome}'` };
  });
  await step("Mette maps KV2.K01.TT205 to the flue gas fan, then retries", METTE, "web", "toast 'Retry: done.'; the signal opens a work request; it leaves Parked signals", async () => {
    const m = await call(METTE, "POST", "/signal-mapping/map-tag-to-asset", { tagId: tag("KV2.K01.TT205"), assetId: asset("10017740") });
    // The mapping reaches Maintenance through the DMZ message TagMapped (NoteTagMapped); wait for it before the retry.
    await sleep(2500);
    const page = await open(METTE, "/parked-signals");
    await confirmRow(page, "KV2.K01.TT205", "Retry");
    const done = await page.getByRole("status").filter({ hasText: "done" }).first().waitFor({ timeout: 8000 }).then(() => true, () => false);
    const w = await until(JONAS, "/maintenance/work-request-rows", (r) => r.some((x) => x.tagName === "KV2.K01.TT205"));
    const gone = await until(METTE, "/maintenance/parked-signals", (r) => !r.some((x) => x.tagName === "KV2.K01.TT205"), 8000);
    await page.reload({ waitUntil: "load" }); await page.waitForTimeout(1500);
    return { pass: m.status === 201 && done && !!w && !!gone, actual: `map ${m.status}; toast: ${done}; request opened: ${!!w}; off parked list: ${!!gone}`, shot: await shot(page, "mette-parked-after-retry") };
  });
  await step("SCADA raises an alarm on KV2.P02.VT201 (its mapping was removed by Sofie)", BROKER, "broker", "parked; Jonas's Needs attention lists it under parked signals", async () => {
    await alarm("SCADA-KV2-884333", "KV2.P02.VT201", "HI", 2, 6.8, "mm/s", 6.3, "DH pump 2 motor vibration high", 60);
    await triaged("KV2.P02.VT201", 1);
    const [s] = await signalsOf("KV2.P02.VT201");
    parkedVt201 = s?.signalId;
    const pp = await until(JONAS, "/maintenance/parked-signals-for-planner", (r) => r.some((x) => x.signalId === parkedVt201));
    return { pass: s?.outcome === "parked: the tag has no asset" && !!pp, actual: `outcome '${s?.outcome}'; on Jonas's list: ${!!pp}` };
  });
  await step("Mette maps KV2.P02.VT201 to the new motor; Jonas retries the parked signal", JONAS, "web", "toast 'Retry: done.'; the signal opens a work request for asset 10031002", async () => {
    const m = await call(METTE, "POST", "/signal-mapping/map-tag-to-asset", { tagId: tag("KV2.P02.VT201"), assetId: asset("10031002") });
    await sleep(2500);
    const page = await open(JONAS, "/needs-attention");
    const before = await shot(page, "jonas-needs-attention-parked");
    await confirmRow(page, "KV2.P02.VT201", "Retry");
    const done = await page.getByRole("status").filter({ hasText: "done" }).first().waitFor({ timeout: 8000 }).then(() => true, () => false);
    const w = await until(JONAS, "/maintenance/work-request-rows", (r) => r.some((x) => x.tagName === "KV2.P02.VT201"));
    const row = w?.find((x) => x.tagName === "KV2.P02.VT201");
    return { pass: m.status === 201 && done && row?.assetNumber === "10031002", actual: `map ${m.status}; toast: ${done}; request asset ${row?.assetNumber ?? "none"}`, shot: before };
  });
  await step("The control engineer tries the planner's retry", METTE, "api", "403", async () => {
    const r = await call(METTE, "POST", "/maintenance/retry-parked-signal-as-planner", { signalId: parkedVt201 });
    return { pass: r.status === 403, actual: String(r.status) };
  });
  await step("Condition monitoring reports a finding on KV2.P03.VT301", BROKER, "broker", "the finding is a signal of kind 'finding'; it joins or opens a request for its problem", async () => {
    await publish("ot.cm.events", "finding.reported", {
      cmFindingId: "CM-2026-1187", tagName: "KV2.P03.VT301", diagnosisCode: "BRG-OUTER-RACE", diagnosis: "Outer race defect on the drive-end bearing",
      severityZone: "C", recommendation: "Replace the bearing within 4 weeks.", analyst: "K. Dahl", reportedAt: at(1),
    });
    await triaged("KV2.P03.VT301", 4);
    const s = (await signalsOf("KV2.P03.VT301")).find((x) => x.signalKind === "finding" || x.sourceRef === "CM-2026-1187");
    return { pass: !!s && /opened|joined/.test(s.outcome), actual: `finding signal outcome '${s?.outcome}'` };
  });
  await step("Mette's and Jonas's screens at the end", METTE, "web", "screens load with the flow data", async () => {
    const a = await open(METTE, "/tags"); await shot(a, "mette-tags-end");
    const b = await open(METTE, "/signals"); await shot(b, "mette-signals-end");
    const c = await open(JONAS, "/work-requests"); const s = await shot(c, "jonas-work-requests-end");
    return { pass: true, actual: "3 screens captured", shot: s };
  });

  await browser.close();
}

try {
  await main();
} catch (e) {
  console.error(e);
  results.push({ flow, step: "script", who: "-", via: "-", expected: "the script runs to the end", pass: false, actual: e.message });
}
await browser?.close().catch(() => {});
writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2) + "\n");
const failed = results.filter((r) => !r.pass).length;
console.log(`\n${results.length} steps, ${results.length - failed} pass, ${failed} fail`);
process.exit(failed ? 1 : 0);
