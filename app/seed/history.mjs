// Six weeks of maintenance history for the energy seed (emf-r3fhn), played through the app as production would: the
// historian configures the history tags, Mette maps them, SCADA raises an alarm, the request opener opens a work request,
// the ERP makes, closes or declines its work order. The app stamps a work request with its own clock (openedAt,
// openedOn), so before each step the seed moves the app's demo clock to the time of that step (ADR-0151) and waits
// until the app has done the step. At the end the clock is the real time again.
import { historySteps, historyTags, planHistory } from "./history-plan.mjs";

const MINUTE = 60_000;

/**
 * Plays the plan of the six weeks before now. io: publish, send, read, until (from seed.mjs), clock (demo-clock.mjs),
 * mette and jonas (the seed people), assets (assetNumber to assetId). Returns the number of alarms (signals) and the
 * work requests, so seed.mjs can count on from there.
 */
export async function seedHistory(io, now = Date.now()) {
  const { publish, send, read, until, clock, mette, jonas, assets } = io;
  const requests = planHistory(now);
  const start = Math.min(...requests.map((r) => r.raisedAt)) - 24 * 60 * MINUTE;
  try {
    // The tags come a day before the first alarm, and Mette maps each to its asset.
    await clock.moveTo(start);
    for (const [tagName, tagDescription, engineeringUnit, plantCode, , limits] of historyTags)
      await publish("ot.historian.events", "tag.configured", { tagName, tagDescription, engineeringUnit, plantCode, configuredAt: new Date(start).toISOString(), ...limits }, { noId: true, quiet: true });
    const tagRows = await until(mette, "/signal-mapping/tags", (r) => historyTags.every(([name]) => r.some((t) => t.tagName === name)), "the history tags");
    for (const [tagName, , , , assetNumber] of historyTags)
      await send(mette, "/signal-mapping/map-tag-to-asset", { tagId: tagRows.find((t) => t.tagName === tagName).tagId, assetId: assets[assetNumber], note: "" });
    // Maintenance notes the asset of each tag (AssetForTagNoted) before the first alarm comes, else the alarm is parked.
    const historyAssets = new Set(historyTags.map((t) => t[4]));
    await until(jonas, "/maintenance/asset-alarm-status", (r) => [...historyAssets].every((a) => r.some((x) => x.assetNumber === a)), "the assets of the history tags");
    await new Promise((r) => setTimeout(r, 1500));

    const known = new Set((await read(jonas, "/maintenance/work-request-rows")).map((w) => w.workRequestId));
    let signals = (await read(jonas, "/maintenance/signals")).length;
    const kpi = async (request, test, what) =>
      until(jonas, `/maintenance/work-request-kpi-rows?workRequestId=${request.id}`, (r) => r.length === 1 && test(r[0]), what);
    let n = 0;
    for (const step of historySteps(requests)) {
      const { request } = step;
      const [tagName, , unit, , , limits, [condition, priority, measuredValue, alarmText]] = request.tag;
      const at = (t) => new Date(t).toISOString();
      await clock.moveTo(step.at);
      if (step.kind === "open") {
        n += 1;
        const otEventId = `SCADA-${tagName.slice(0, 3)}-${700000 + n}`;
        request.otEventId = otEventId;
        const limitValue = limits.hiHiLimit && condition === "HIHI" ? limits.hiHiLimit : limits.hiLimit ?? limits.loLimit;
        await publish("ot.scada.alarms", "alarm.raised", { otEventId, tagName, condition, priority, measuredValue, unit, limitValue, alarmText, raisedAt: at(request.raisedAt) }, { quiet: true });
        signals += 1;
        const rows = await until(jonas, "/maintenance/work-request-rows", (r) => r.some((w) => w.tagName === tagName && !known.has(w.workRequestId)), `the work request of ${otEventId}`);
        request.id = rows.find((w) => w.tagName === tagName && !known.has(w.workRequestId)).workRequestId;
        known.add(request.id);
        // The answer watch schedules its wake-up after the event commits; give it the time of this step.
        await new Promise((r) => setTimeout(r, 400));
      } else if (step.kind === "return") {
        await publish("ot.scada.alarms", "alarm.returned-to-normal", { otEventId: request.otEventId, tagName, condition, measuredValue: +(measuredValue * 0.9).toFixed(2), unit, returnedAt: at(step.at) }, { quiet: true });
      } else if (step.kind === "workOrder") {
        request.workOrderNumber = String(4000170000 + n * 7 + Math.floor(step.at / MINUTE) % 7);
        await publish("it.erp.workorders", "workorder.created", { workRequestId: request.id, workOrderNumber: request.workOrderNumber, plannerGroup: priority === 1 ? "ELE" : "MEC", createdAt: at(step.at) }, { quiet: true });
        await kpi(request, (row) => row.workOrderCreatedAt !== null, `the work order of ${request.otEventId}`);
      } else if (step.kind === "close") {
        await publish("it.erp.workorders", "workorder.closed", { workRequestId: request.id, workOrderNumber: request.workOrderNumber, closingText: "Repaired and tested; back in service.", closedAt: at(step.at) }, { quiet: true });
        await kpi(request, (row) => row.closedAt !== null, `the closing of ${request.otEventId}`);
      } else if (step.kind === "decline") {
        await publish("it.erp.workorders", "workorder.request-declined", { workRequestId: request.id, reasonCode: "DUPLICATE", reasonText: "A work order for this fault exists already.", declinedAt: at(step.at) }, { quiet: true });
        await kpi(request, (row) => row.open === false, `the decline of ${request.otEventId}`);
      }
    }
    await until(jonas, "/maintenance/signals", (r) => r.length >= signals && r.every((x) => x.outcome !== "waiting for triage"), "the triage of the history alarms");
    const open = requests.filter((r) => r.workOrderAt && !r.closedAt).length;
    console.log(`history: ${requests.length} work requests over six weeks (${requests.filter((r) => r.closedAt).length} closed, ${requests.filter((r) => r.declinedAt).length} declined, ${open} open), ${historyTags.length} tags`);
    return { signals, requests: requests.length };
  } finally {
    await clock.reset();
  }
}
