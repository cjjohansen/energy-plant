// node --test seed/history-plan.test.mjs: the history plan of the energy seed (emf-r3fhn), with no app.
import { test } from "node:test";
import assert from "node:assert/strict";
import { historyState, historySteps, historyTags, planHistory } from "./history-plan.mjs";

const now = Date.parse("2026-11-30T09:00:00Z");
const DAY = 86_400_000;
const plan = planHistory(now);

test("the plan is the same on each run for one now", () => {
  assert.deepEqual(planHistory(now), plan);
});

test("the work requests open over the six weeks before today, in daytime", () => {
  const today = Math.floor(now / DAY) * DAY;
  assert.ok(plan.length >= 40, `${plan.length} requests`);
  assert.ok(plan.every((r) => r.openAt >= today - 42 * DAY && r.openAt < today));
  assert.ok(plan.every((r) => new Date(r.openAt).getUTCHours() >= 6 && new Date(r.openAt).getUTCHours() < 18));
  const lastTwoWeeks = new Set(plan.filter((r) => r.openAt >= today - 14 * DAY).map((r) => Math.floor(r.openAt / DAY)));
  assert.ok(lastTwoWeeks.size >= 9, `requests on ${lastTwoWeeks.size} of the last 14 days`);
});

test("a tag has at most one open request at a time, so no alarm joins one", () => {
  for (const [tagName] of historyTags) {
    const own = plan.filter((r) => r.tag[0] === tagName);
    for (let i = 1; i < own.length; i++) {
      const before = own[i - 1];
      assert.ok((before.declinedAt ?? before.closedAt ?? Infinity) <= own[i].openAt, `${tagName} overlaps`);
    }
  }
});

test("the backlog has requests under 7 days, 7 to 30 days and over 30 days old", () => {
  const open = plan.filter((r) => r.workOrderAt && !r.closedAt).map((r) => (now - r.openAt) / DAY);
  assert.ok(open.some((d) => d < 7) && open.some((d) => d >= 7 && d <= 30) && open.some((d) => d > 30), JSON.stringify(open.map(Math.round)));
});

test("each request has one fate, and its steps come in order", () => {
  for (const r of plan) {
    assert.ok(!(r.declinedAt && r.workOrderAt));
    assert.ok(r.raisedAt < r.openAt && r.openAt < r.returnedAt);
    if (r.closedAt) assert.ok(r.workOrderAt < r.closedAt && r.closedAt < now);
  }
  const steps = historySteps(plan);
  assert.ok(steps.every((s, i) => i === 0 || steps[i - 1].at <= s.at));
  for (const r of plan) {
    const kinds = steps.filter((s) => s.request === r).map((s) => s.kind);
    assert.equal(kinds[0], "open");
  }
});

test("the history marker: missing with no history tag, present with all, partial with some", () => {
  const all = historyTags.map(([tagName]) => tagName);
  assert.deepEqual(historyState(["KV2.P03.VT301", "KV2.T01.PT101"]), { state: "missing", found: 0, total: 16 });
  assert.deepEqual(historyState([...all, "KV2.P03.VT301"]), { state: "present", found: 16, total: 16 });
  assert.deepEqual(historyState(all.slice(0, 3)), { state: "partial", found: 3, total: 16 });
  assert.equal(historyState([]).state, "missing");
});
