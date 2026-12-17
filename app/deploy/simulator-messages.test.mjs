// Tests of the plant simulator's messages (ep-5w0): each message has the exchange and routing key of
// contracts/asyncapi.yaml and a payload that fits its JSON Schema in contracts/schemas. Run: node --test app/deploy
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ALARMS, FINDINGS, TAG_TEMPLATES, ASSET_TEMPLATES, DECLINE_REASONS, freeNumber, nextAssetNumber, alarmRaised,
  alarmReturnedToNormal, findingReported, tagConfigured, assetRegistered, assetDecommissioned, workOrderCreated,
  workOrderRequestDeclined, tapsExchange, tapBindingKeys, rateLimiter,
} from "./simulator-messages.mjs";

const contracts = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "contracts");
const asyncapi = readFileSync(join(contracts, "asyncapi.yaml"), "utf8").replace(/\r\n/g, "\n");  // a Windows checkout has CRLF
const schema = (name) => JSON.parse(readFileSync(join(contracts, "schemas", `${name}.v1.schema.json`), "utf8"));
const NOW = Date.UTC(2026, 11, 17, 9, 30, 0);

/** The payload fits the schema: every required property, no other property, and each value of its type and format. */
function fits(payload, s) {
  for (const key of s.required ?? []) assert.ok(key in payload, `${s.title ?? ""}: ${key} is missing`);
  for (const [key, value] of Object.entries(payload)) {
    const p = s.properties[key];
    assert.ok(p, `${key} is not in the schema`);
    if (p.type === "string") assert.equal(typeof value, "string", key);
    if (p.type === "number") assert.ok(Number.isFinite(value), key);
    if (p.type === "integer") assert.ok(Number.isInteger(value), key);
    if (p.format === "date-time") assert.match(value, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/, key);
    if (p.format === "date") assert.match(value, /^\d{4}-\d\d-\d\d$/, key);
    if (p.format === "uuid") assert.match(value, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/, key);
  }
}

/** The channel of contracts/asyncapi.yaml has this routing key (address) and this exchange. */
function channel(m, routingKey, exchange) {
  assert.equal(m.routingKey, routingKey);
  assert.equal(m.exchange, exchange);
  const block = asyncapi.split(/\n  (?=\w+:\n    address:)/).find((c) => c.includes(`address: ${routingKey}\n`));
  assert.ok(block, `no channel with address ${routingKey}`);
  assert.match(block, new RegExp(`name: ${exchange.replace(/\./g, "\\.")}\\n`));
}

const WR = "0b9f6c8e-2f0d-4f4a-9a57-3c1d2e4f5a6b";

test("every message is on its contract channel and fits its schema", () => {
  for (const a of ALARMS) {
    const raised = alarmRaised(a, "SCADA-KV2-1234567", NOW);
    channel(raised, "alarm.raised", "ot.scada.alarms");
    fits(raised.payload, schema("Scada.AlarmRaised"));
    const back = alarmReturnedToNormal(a, "SCADA-KV2-1234567", NOW);
    channel(back, "alarm.returned-to-normal", "ot.scada.alarms");
    fits(back.payload, schema("Scada.AlarmReturnedToNormal"));
  }
  for (const f of FINDINGS) {
    const m = findingReported(f, "CM-2026-1234567", "K. Dahl", NOW);
    channel(m, "finding.reported", "ot.cm.events");
    fits(m.payload, schema("ConditionMonitoring.FindingReported"));
  }
  for (const t of TAG_TEMPLATES) {
    const m = tagConfigured(t, t.from, NOW);
    channel(m, "tag.configured", "ot.historian.events");
    fits(m.payload, schema("Scada.TagConfigured"));
    assert.equal(m.options.noId, true, "TagConfigured goes without a message_id, as in seed.mjs");
  }
  for (const t of ASSET_TEMPLATES) {
    const m = assetRegistered(t, "39000003", NOW);
    channel(m, "asset.registered", "it.erp.assets");
    fits(m.payload, schema("Erp.AssetRegistered"));
  }
  const gone = assetDecommissioned("39000003", NOW);
  channel(gone, "asset.decommissioned", "it.erp.assets");
  fits(gone.payload, schema("Erp.AssetDecommissioned"));
  const order = workOrderCreated(WR, "4000123456", "MEC", NOW);
  channel(order, "workorder.created", "it.erp.workorders");
  fits(order.payload, schema("Erp.WorkOrderCreated"));
  for (const r of DECLINE_REASONS) {
    const m = workOrderRequestDeclined(WR, r, NOW);
    channel(m, "workorder.request-declined", "it.erp.workorders");
    fits(m.payload, schema("Erp.WorkOrderRequestDeclined"));
  }
});

test("the alarms and findings name tags that the seed configures", () => {
  const seed = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "seed", "seed.mjs"), "utf8");
  for (const { tagName } of [...ALARMS, ...FINDINGS]) assert.ok(seed.includes(`["${tagName}", "`), `${tagName} is not a seeded tag`);
});

test("a new tag takes the first free name of its range, and none when the range is used", () => {
  assert.equal(freeNumber("KV2.P03.VT", 350, 352, ["KV2.P03.VT301", "KV2.P03.VT350"]), 351);
  assert.equal(freeNumber("KV2.P03.VT", 350, 351, ["KV2.P03.VT350", "KV2.P03.VT351"]), null);
});

test("a new asset number follows the simulator's own numbers and ignores the seeded ones", () => {
  assert.equal(nextAssetNumber(["10023418", "20007701"]), "39000001");
  assert.equal(nextAssetNumber(["10023418", "39000001", "39000004"]), "39000005");
});

test("the tap listens to the OT, ERP and DMZ exchanges only", () => {
  for (const name of ["ot.scada.alarms", "ot.historian.values", "it.erp.assets", "it.erp.workorders", "dmz.maintenance.requests"]) assert.ok(tapsExchange(name), name);
  for (const name of ["", "amq.topic", "it.other", "wolverine.dead-letter", "demo.simulator.tap"]) assert.ok(!tapsExchange(name), name);
  assert.deepEqual(tapBindingKeys("topic"), ["#"]);
  assert.deepEqual(tapBindingKeys("fanout"), [""]);
});

test("the rate limit allows the limit in the window, then makes the client wait", () => {
  const limit = rateLimiter(2, 60_000);
  assert.equal(limit.take("a", 0), 0);
  assert.equal(limit.take("a", 1000), 0);
  assert.equal(limit.take("a", 2000), 58_000);
  assert.equal(limit.take("b", 2000), 0);
  assert.equal(limit.take("a", 60_001), 0);
});
