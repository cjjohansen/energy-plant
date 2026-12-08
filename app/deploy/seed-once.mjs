#!/usr/bin/env node
// Seeds the energy demo once (emf-qq2tf): waits until the API and the RabbitMQ management API answer, then runs
// seed.mjs only when the database is empty, which means that GET /signal-mapping/assets gives no row. On a seeded
// database it adds the six weeks of history (seed.mjs --history-only) when the history marker shows that it is missing:
// none of the 16 history tags is in GET /signal-mapping/tags (emf-u55r9). So a database seeded before the history
// existed gets it at the next start, with no manual step and no wipe. Then a redeploy on the same database seeds
// nothing. The history step resets the demo clock when it ends, also when it fails. The API must accept the development
// headers (KAIROS_DEMO=1 outside Development, ADR-0134). seed.mjs publishes the foreign messages (ERP, historian, SCADA,
// condition monitoring) through the management API of KAIROS_SEED_RABBIT; all its data is made up. seed.mjs moves the
// app's demo clock, which outside Development needs the API's KAIROS_DEMO_CLOCK_TOKEN (emf-kp4op); start.sh gives the API
// and this script the same one, and seed.mjs gets it from this script's environment.
//
// Usage: node seed-once.mjs [baseUrl]   default http://127.0.0.1:8080
// Env:   KAIROS_SEED_RABBIT        the RabbitMQ management URL with its user, http://user:password@host:15672
//        KAIROS_DEMO_CLOCK_TOKEN   the API's seed token for the demo clock (start.sh sets it)
// Exit: 0 seeded or not needed, 1 the seed or the history step failed, the history is partial, or KAIROS_SEED_RABBIT is
//       missing, 2 the API or broker did not answer in time.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

// The image copies seed/*.mjs beside this script (deploy/Dockerfile); in the repo they are in ../seed.
const here = dirname(fileURLToPath(import.meta.url));
const seedDir = existsSync(join(here, "seed.mjs")) ? here : join(here, "..", "seed");
const seed = join(seedDir, "seed.mjs");
const { historyState } = await import(pathToFileURL(join(seedDir, "history-plan.mjs")).href);

const base = (process.argv[2] ?? "http://127.0.0.1:8080").replace(/\/$/, "");
const rabbitUrl = process.env.KAIROS_SEED_RABBIT;
if (!rabbitUrl) {
  console.error("seed-once: KAIROS_SEED_RABBIT is not set; nothing seeded");
  process.exit(1);
}
const rabbit = new URL(rabbitUrl);
// Mette, the control engineer of strandvig.kairos.seed.yml: the same uuid as seed.mjs personId("mette").
const personId = (key) => {
  const h = createHash("sha256").update(`kairos-seed:${key}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const mette = { "X-Dev-User": personId("mette"), "X-Dev-Roles": "ot-engineer", Accept: "application/json" };
const deadline = Date.now() + 300_000;

async function assets() {
  const res = await fetch(`${base}/signal-mapping/assets`, { headers: mette });
  if (res.status === 401 || res.status === 403) throw new Error(`GET /signal-mapping/assets ${res.status}: is KAIROS_DEMO=1 set on the API?`);
  if (!res.ok) throw new Error(`GET /signal-mapping/assets ${res.status}`);
  return res.json();
}

async function broker() {
  const auth = "Basic " + Buffer.from(`${decodeURIComponent(rabbit.username)}:${decodeURIComponent(rabbit.password)}`).toString("base64");
  const res = await fetch(`${rabbit.origin}/api/overview`, { headers: { Authorization: auth } });
  if (res.status === 401) throw new Error(`GET ${rabbit.origin}/api/overview 401: check the user and password in KAIROS_SEED_RABBIT`);
  if (!res.ok) throw new Error(`GET ${rabbit.origin}/api/overview ${res.status}`);
}

/** Calls the check until it answers; a fatal error (wrong settings) stops at once. */
async function wait(what, check) {
  for (;;) {
    try {
      return await check();
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      if (message.includes("KAIROS_")) {
        console.error(`seed-once: ${message}`);
        process.exit(1);
      }
      if (Date.now() > deadline) {
        console.error(`seed-once: ${what} did not answer: ${message}`);
        process.exit(2);
      }
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

async function tagNames() {
  const res = await fetch(`${base}/signal-mapping/tags`, { headers: mette });
  if (!res.ok) throw new Error(`GET /signal-mapping/tags ${res.status}`);
  return (await res.json()).map((t) => t.tagName);
}

const rows = await wait(`the API at ${base}`, assets);
if (Array.isArray(rows) && rows.length > 0) {
  console.log(`seed-once: ${rows.length} asset(s) found; the database is seeded already`);
  const history = historyState(await wait(`the API at ${base}`, tagNames));
  if (history.state === "present") {
    console.log(`seed-once: the ${history.total} history tags are there; the history is seeded already`);
    process.exit(0);
  }
  if (history.state === "partial") {
    console.error(`seed-once: only ${history.found} of the ${history.total} history tags are there: an earlier history step ` +
      "stopped early. It is not repeated; reset the database to seed again");
    process.exit(1);
  }
  await wait(`the RabbitMQ management API at ${rabbit.origin}`, broker);
  console.log(`seed-once: none of the ${history.total} history tags is there; running seed.mjs --history-only`);
  const run = spawnSync(process.execPath, [seed, base, "--rabbit", rabbitUrl, "--history-only"], { stdio: "inherit" });
  console.log(`seed-once: the history step ${run.status === 0 ? "ended" : "failed"}`);
  process.exit(run.status === 0 ? 0 : 1);
}
await wait(`the RabbitMQ management API at ${rabbit.origin}`, broker);
console.log("seed-once: empty database; running seed.mjs");
const run = spawnSync(process.execPath, [seed, base, "--rabbit", rabbitUrl], { stdio: "inherit" });
process.exit(run.status === 0 ? 0 : 1);
