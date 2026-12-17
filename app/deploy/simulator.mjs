#!/usr/bin/env node
// The plant simulator of the energy demo (ep-5w0). Hand-written, demo only (KAIROS_DEMO=1); not generated, so the
// factory never overwrites it. start.sh starts it in front of the API when the demo flag is on:
//   - GET /simulator is a page with buttons that act as the foreign systems (SCADA, condition monitoring, the
//     historian, the ERP). Each button publishes one real message on RabbitMQ, the same way seed/seed.mjs does (the
//     management API of KAIROS_SEED_RABBIT), in the shapes of contracts/asyncapi.yaml (simulator-messages.mjs).
//   - The page shows a live log of the last 50 messages on the ot.*, it.erp.* and dmz.* exchanges. A tap queue of its
//     own (demo.simulator.tap) is bound to each of these exchanges; this server reads it and streams the messages to
//     the page (server-sent events). The browser never sees the broker, its address or its password.
//   - Every other request goes to the API unchanged (a reverse proxy, also for WebSocket upgrades), so the app and the
//     simulator have one address and the links of the page open the app's screens.
// Safe for a public demo: a visitor picks fixed choices only (no free text reaches the broker), the actions have a rate
// limit per client and in total, and the simulator decommissions only the assets it registered itself.
//
// Usage: node simulator.mjs
// Env:   PORT                     the public port (default 8080)
//        KAIROS_SIMULATOR_API     the API behind it (default http://127.0.0.1:8081)
//        KAIROS_SEED_RABBIT       the RabbitMQ management URL with its user, http://user:password@host:15672
import http from "node:http";
import net from "node:net";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  PEOPLE, SCREENS, ALARMS, FINDINGS, ANALYSTS, TAG_TEMPLATES, ASSET_TEMPLATES, PLANNER_GROUPS, DECLINE_REASONS, SIM_ASSET_BASE,
  freeNumber, nextAssetNumber, alarmRaised, alarmReturnedToNormal, findingReported, tagConfigured, assetRegistered,
  assetDecommissioned, workOrderCreated, workOrderRequestDeclined, tapsExchange, tapBindingKeys, rateLimiter,
} from "./simulator-messages.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const page = readFileSync(join(here, "simulator.html"));
const port = Number(process.env.PORT || 8080);
const api = new URL(process.env.KAIROS_SIMULATOR_API || "http://127.0.0.1:8081");
if (!process.env.KAIROS_SEED_RABBIT) {
  console.error("simulator: KAIROS_SEED_RABBIT is not set");
  process.exit(1);
}
const rabbit = new URL(process.env.KAIROS_SEED_RABBIT);
const rabbitAuth = "Basic " + Buffer.from(`${decodeURIComponent(rabbit.username)}:${decodeURIComponent(rabbit.password)}`).toString("base64");
const TAP = "demo.simulator.tap";
const LOG_SIZE = 50;
const log = (text) => console.log(`simulator: ${text}`);

// ---- RabbitMQ (the management API, as seed.mjs) ----

async function mq(method, path, body) {
  const res = await fetch(`${rabbit.origin}/api${path}`, {
    method,
    headers: { Authorization: rabbitAuth, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10_000),
  });
  const text = await res.text();
  if (!res.ok) throw Object.assign(new Error(`${method} ${path} ${res.status} ${text.slice(0, 200)}`), { status: res.status });
  return text ? JSON.parse(text) : null;
}

/** Publishes one foreign message on its exchange, as seed.mjs publish() does. */
async function publish({ exchange, routingKey, payload, options }) {
  const body = await mq("POST", `/exchanges/%2F/${encodeURIComponent(exchange)}/publish`, {
    properties: options.noId ? { content_type: "application/json" } : { content_type: "application/json", message_id: crypto.randomUUID() },
    routing_key: routingKey,
    payload: JSON.stringify(payload),
    payload_encoding: "string",
  });
  if (body?.routed !== true) throw new Error(`${exchange} ${routingKey}: no queue took the message (is the app connected to the broker?)`);
  log(`pub ${exchange} ${routingKey}`);
}

// ---- The tap queue and the message log ----

const entries = [];  // the last LOG_SIZE messages, oldest first
let seq = 0;
const listeners = new Set();
const bound = new Set();  // "exchange binding-key" pairs bound in this run

function remember(entry) {
  entries.push(entry);
  if (entries.length > LOG_SIZE) entries.shift();
  const line = `id: ${entry.seq}\ndata: ${JSON.stringify(entry)}\n\n`;
  for (const res of listeners) res.write(line);
}

/** Declares the tap queue (bounded: the newest 50 messages, none older than an hour) and binds it to every OT, ERP and
 *  DMZ exchange. Runs again every 20 seconds, so an exchange the app declares later (dmz.*) and a restarted broker are
 *  picked up. */
async function bindTap() {
  await mq("PUT", `/queues/%2F/${TAP}`, {
    durable: true, auto_delete: false,
    arguments: { "x-max-length": LOG_SIZE, "x-overflow": "drop-head", "x-message-ttl": 3_600_000 },
  });
  const exchanges = (await mq("GET", "/exchanges/%2F?columns=name,type")) ?? [];
  const names = new Set(exchanges.map((e) => e.name));
  // A binding of a queue that was declared again is gone: check the bindings, not only this run's memory.
  const existing = new Set(((await mq("GET", `/queues/%2F/${TAP}/bindings`)) ?? []).map((b) => `${b.source} ${b.routing_key}`));
  for (const key of bound) if (!existing.has(key) || !names.has(key.split(" ")[0])) bound.delete(key);
  for (const { name, type } of exchanges.filter((e) => tapsExchange(e.name))) {
    for (const key of tapBindingKeys(type)) {
      if (bound.has(`${name} ${key}`) && existing.has(`${name} ${key}`)) continue;
      await mq("POST", `/bindings/%2F/e/${encodeURIComponent(name)}/q/${TAP}`, { routing_key: key });
      bound.add(`${name} ${key}`);
      log(`tap bound to ${name} (${type}, key "${key}")`);
    }
  }
}

/** Takes the waiting messages off the tap queue into the log. */
async function drainTap() {
  const got = await mq("POST", `/queues/%2F/${TAP}/get`, { count: LOG_SIZE, ackmode: "ack_requeue_false", encoding: "auto", truncate: 8000 });
  const now = new Date().toISOString();
  for (const m of got ?? []) {
    const ts = m.properties?.timestamp;
    remember({
      seq: ++seq,
      exchange: m.exchange,
      routingKey: m.routing_key,
      at: typeof ts === "number" ? new Date(ts * 1000).toISOString() : now,
      body: m.payload_encoding === "string" ? m.payload : "(binary payload)",
    });
  }
}

let lastBind = 0;
async function tapLoop() {
  for (;;) {
    try {
      if (Date.now() - lastBind > 20_000) {
        lastBind = Date.now();
        await bindTap();
      }
      await drainTap();
    } catch (e) {
      if (e.status === 404) lastBind = 0;  // the queue is gone (a restarted broker): declare it again
      else log(`tap: ${e.message}`);
      await sleep(4000);
    }
    await sleep(listeners.size > 0 ? 1000 : 3000);
  }
}

// ---- The app's data that the choices need (read as the demo people, with the development headers) ----

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cache = new Map();

async function read(person, path) {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < 3000) return hit.rows;
  const res = await fetch(new URL(path, api), {
    headers: { "X-Dev-User": PEOPLE[person].id, "X-Dev-Roles": PEOPLE[person].role, Accept: "application/json" },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`GET ${path} ${res.status}`);
  const rows = await res.json();
  cache.set(path, { at: Date.now(), rows });
  return rows;
}

const tags = () => read("mette", "/signal-mapping/tags");
const assets = () => read("mette", "/signal-mapping/assets");
const waitingRequests = async () => (await read("jonas", "/maintenance/work-request-rows"))
  .filter((w) => w.status === "waiting for the ERP")
  .sort((a, b) => String(b.openedAt).localeCompare(String(a.openedAt)))
  .slice(0, 12);
const ownAssets = async () => (await assets()).filter((a) => Number(a.assetNumber) > SIM_ASSET_BASE && !a.decommissioned);

// The alarms this simulator raised and that are still active (this run only), newest first.
const activeAlarms = [];

async function options() {
  const [tagRows, assetRows, requests] = await Promise.all([tags(), assets(), waitingRequests()]);
  const tagNames = tagRows.map((t) => t.tagName);
  const own = assetRows.filter((a) => Number(a.assetNumber) > SIM_ASSET_BASE && !a.decommissioned);
  return {
    ready: assetRows.length > 0,
    alarms: ALARMS.map((a) => ({ id: a.id, label: `${a.tagName} ${a.condition}: ${a.alarmText}` })),
    activeAlarms: activeAlarms.map((a) => ({ id: a.otEventId, label: `${a.otEventId} ${a.alarm.tagName} ${a.alarm.condition}` })),
    findings: FINDINGS.map((f) => ({ id: f.id, label: `${f.tagName} zone ${f.severityZone}: ${f.diagnosis}` })),
    tagTemplates: TAG_TEMPLATES.map((t) => {
      const n = freeNumber(t.prefix, t.from, t.to, tagNames);
      return { id: t.id, label: n === null ? `${t.description} (no free tag name)` : `${t.prefix}${n}: ${t.description}`, disabled: n === null };
    }),
    assetTemplates: ASSET_TEMPLATES.map((t) => ({ id: t.id, label: `${t.name} at ${t.plantCode} (${t.assetClass})` })),
    ownAssets: own.map((a) => ({ id: a.assetNumber, label: `${a.assetNumber} ${a.assetName}` })),
    workRequests: requests.map((w) => ({ id: w.workRequestId, label: `${w.tagName}: ${w.title} (opened ${String(w.openedAt).slice(0, 16).replace("T", " ")})` })),
    declineReasons: DECLINE_REASONS.map((r) => ({ id: r.id, label: `${r.reasonCode}: ${r.reasonText}` })),
  };
}

// ---- The actions ----

const pick = (list, id, what) => {
  const found = list.find((x) => x.id === id);
  if (!found) throw Object.assign(new Error(`unknown ${what}`), { status: 400 });
  return found;
};
const refuse = (text) => Object.assign(new Error(text), { status: 409 });
const anyOf = (list) => list[Math.floor(Math.random() * list.length)];
const eventNumber = () => String(Date.now()).slice(-7);

/** Runs one action: builds its message from the visitor's choice, publishes it, and names the screen of its effect. */
async function act(action, choice, option) {
  const now = Date.now();
  switch (action) {
    case "alarm-raised": {
      const alarm = pick(ALARMS, choice, "alarm");
      const otEventId = `SCADA-${alarm.tagName.slice(0, 3)}-${eventNumber()}`;
      await publish(alarmRaised(alarm, otEventId, now));
      activeAlarms.unshift({ otEventId, alarm });
      activeAlarms.splice(20);
      return { screen: "signals", text: `SCADA raised ${otEventId} on ${alarm.tagName}.` };
    }
    case "alarm-returned": {
      const i = activeAlarms.findIndex((a) => a.otEventId === choice);
      if (i < 0) throw refuse("That alarm is not active any more; raise an alarm first.");
      const { otEventId, alarm } = activeAlarms[i];
      await publish(alarmReturnedToNormal(alarm, otEventId, now));
      activeAlarms.splice(i, 1);
      return { screen: "signals", text: `SCADA reports ${otEventId} on ${alarm.tagName} back to normal.` };
    }
    case "finding": {
      const finding = pick(FINDINGS, choice, "finding");
      const cmFindingId = `CM-${new Date(now).getUTCFullYear()}-${eventNumber()}`;
      await publish(findingReported(finding, cmFindingId, anyOf(ANALYSTS), now));
      return { screen: "signals", text: `Condition monitoring reported ${cmFindingId} on ${finding.tagName}.` };
    }
    case "tag-configured": {
      const template = pick(TAG_TEMPLATES, choice, "tag");
      cache.delete("/signal-mapping/tags");
      const n = freeNumber(template.prefix, template.from, template.to, (await tags()).map((t) => t.tagName));
      if (n === null) throw refuse("The simulator has used every tag name of this kind.");
      await publish(tagConfigured(template, n, now));
      return { screen: "tagsToMap", text: `The historian configured ${template.prefix}${n}.` };
    }
    case "asset-registered": {
      const template = pick(ASSET_TEMPLATES, choice, "asset");
      cache.delete("/signal-mapping/assets");
      const assetNumber = nextAssetNumber((await assets()).map((a) => a.assetNumber));
      await publish(assetRegistered(template, assetNumber, now));
      return { screen: "assets", text: `The ERP registered asset ${assetNumber}.` };
    }
    case "asset-decommissioned": {
      cache.delete("/signal-mapping/assets");
      const asset = (await ownAssets()).find((a) => a.assetNumber === choice);
      if (!asset) throw refuse("The simulator decommissions only an active asset that it registered itself.");
      await publish(assetDecommissioned(asset.assetNumber, now));
      return { screen: "assets", text: `The ERP took asset ${asset.assetNumber} out of service.` };
    }
    case "workorder-created":
    case "request-declined": {
      cache.delete("/maintenance/work-request-rows");
      const request = (await waitingRequests()).find((w) => w.workRequestId === choice);
      if (!request) throw refuse("That work request does not wait for the ERP any more.");
      if (action === "workorder-created") {
        const workOrderNumber = `4000${eventNumber().slice(-6)}`;
        await publish(workOrderCreated(request.workRequestId, workOrderNumber, anyOf(PLANNER_GROUPS), now));
        return { screen: "workRequests", text: `The ERP created work order ${workOrderNumber} for the request on ${request.tagName}.` };
      }
      const reason = pick(DECLINE_REASONS, option, "reason");
      await publish(workOrderRequestDeclined(request.workRequestId, reason, now));
      return { screen: "workRequests", text: `The ERP declined the request on ${request.tagName} (${reason.reasonCode}).` };
    }
    default:
      throw Object.assign(new Error("unknown action"), { status: 400 });
  }
}

// One action at a time, a second apart: two signals on one tag in the same instant can leave one untriaged (emf-37gux).
let queue = Promise.resolve();
let waiting = 0;
function serial(run) {
  if (waiting >= 4) throw Object.assign(new Error("The simulator is busy; try again in a few seconds."), { status: 429 });
  waiting++;
  const result = queue.then(run);
  queue = result.catch(() => {}).then(() => sleep(1000)).finally(() => { waiting--; });
  return result;
}

// ---- HTTP ----

const perClient = rateLimiter(10, 60_000);   // 10 actions a minute per client
const overall = rateLimiter(60, 60_000);     // 60 actions a minute in total
const MAX_LISTENERS = 200;
// The client address: the one Railway's edge proxy adds (X-Real-IP, else the last X-Forwarded-For entry), not the first
// entry, which a client can write itself. The limit in total holds also for a client that hides its address.
const clientOf = (req) => String(req.headers["x-real-ip"] ?? "").trim()
  || String(req.headers["x-forwarded-for"] ?? "").split(",").pop().trim() || req.socket.remoteAddress || "?";

function json(res, status, body, headers = {}) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers });
  res.end(JSON.stringify(body));
}

async function body(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 2048) throw Object.assign(new Error("request too large"), { status: 413 });
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
  } catch {
    throw Object.assign(new Error("not JSON"), { status: 400 });
  }
}

async function simulator(req, res, path) {
  if (req.method === "GET" && (path === "/simulator" || path === "/simulator/")) {
    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-cache",
      "Content-Security-Policy": "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'",
      "X-Content-Type-Options": "nosniff",
    });
    return res.end(page);
  }
  if (req.method === "GET" && path === "/simulator/api/options") return json(res, 200, await options());
  if (req.method === "GET" && path === "/simulator/api/log") {
    if (listeners.size >= MAX_LISTENERS) return json(res, 503, { error: "Too many viewers of the log; try again later." });
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", "X-Accel-Buffering": "no", Connection: "keep-alive" });
    res.write("retry: 3000\n\n");
    for (const entry of entries) res.write(`id: ${entry.seq}\ndata: ${JSON.stringify(entry)}\n\n`);
    listeners.add(res);
    const beat = setInterval(() => res.write(": ping\n\n"), 20_000);
    req.on("close", () => { clearInterval(beat); listeners.delete(res); });
    return;
  }
  if (req.method === "POST" && path === "/simulator/api/act") {
    const wait = perClient.take(clientOf(req)) || overall.take("all");
    if (wait > 0) return json(res, 429, { error: `Too many actions; try again in ${Math.ceil(wait / 1000)} s.` }, { "Retry-After": String(Math.ceil(wait / 1000)) });
    const { action, choice, option } = await body(req);
    if (typeof action !== "string" || typeof choice !== "string" || (option !== undefined && typeof option !== "string"))
      return json(res, 400, { error: "action and choice are required" });
    const done = await serial(() => act(action, choice, option));
    const screen = SCREENS[done.screen];
    const person = PEOPLE[screen.person];
    return json(res, 200, { text: done.text, screen: { path: screen.path, label: screen.label, person: { id: person.id, role: person.role, name: person.name } } });
  }
  return json(res, 404, { error: "not found" });
}

// The API behind this server: every request that is not the simulator's goes there unchanged.
const agent = new http.Agent({ keepAlive: true, maxSockets: 256 });
const HOP = new Set(["connection", "keep-alive", "proxy-connection", "upgrade", "te", "trailer"]);

function forwardedHeaders(req) {
  const headers = { ...req.headers };
  const client = req.socket.remoteAddress ?? "";
  headers["x-forwarded-for"] = headers["x-forwarded-for"] ? `${headers["x-forwarded-for"]}, ${client}` : client;
  headers["x-forwarded-proto"] ??= "http";
  headers["x-forwarded-host"] ??= headers.host ?? "";
  return headers;
}

function proxy(req, res) {
  const headers = forwardedHeaders(req);
  for (const h of HOP) delete headers[h];
  const upstream = http.request({ hostname: api.hostname, port: api.port, method: req.method, path: req.url, headers, agent }, (up) => {
    const out = {};
    for (const [k, v] of Object.entries(up.headers)) if (!HOP.has(k)) out[k] = v;
    res.writeHead(up.statusCode ?? 502, out);
    up.pipe(res);
  });
  upstream.on("error", () => {
    if (!res.headersSent) res.writeHead(502, { "Content-Type": "text/plain" });
    res.end("The app does not answer yet; try again in a moment.");
  });
  res.on("close", () => upstream.destroy());
  req.pipe(upstream);
}

function proxyUpgrade(req, socket, head) {
  const upstream = net.connect(Number(api.port || 80), api.hostname, () => {
    const headers = forwardedHeaders(req);
    const lines = [`${req.method} ${req.url} HTTP/${req.httpVersion}`];
    for (const [k, v] of Object.entries(headers)) for (const one of [].concat(v)) lines.push(`${k}: ${one}`);
    upstream.write(lines.join("\r\n") + "\r\n\r\n");
    if (head?.length) upstream.write(head);
    socket.pipe(upstream).pipe(socket);
  });
  const close = () => { socket.destroy(); upstream.destroy(); };
  upstream.on("error", close);
  socket.on("error", close);
}

const server = http.createServer(async (req, res) => {
  const path = (req.url ?? "/").split("?")[0];
  if (path !== "/simulator" && !path.startsWith("/simulator/")) return proxy(req, res);
  try {
    await simulator(req, res, path);
  } catch (e) {
    const status = e.status ?? 502;
    if (status >= 500) log(`${req.method} ${path}: ${e.message}`);
    if (!res.headersSent) json(res, status, { error: status >= 500 ? "The app or the broker does not answer yet; try again in a moment." : e.message });
    else res.end();
  }
});
server.on("upgrade", proxyUpgrade);
server.requestTimeout = 0;      // the log is a long stream, and SignalR long polling holds a request
server.keepAliveTimeout = 65_000;
server.listen(port, () => log(`listening on ${port}; the API is ${api.origin}; the page is /simulator`));
tapLoop();
