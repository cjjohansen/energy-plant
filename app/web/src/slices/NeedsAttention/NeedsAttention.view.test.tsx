// Created by kairos-factory from strandvig.kairos.yml (slice NeedsAttention). This file is yours: the factory creates
// it once and never overwrites it. The tests of present.ts: they pin its default bodies. Change them when you change
// present.ts.
import { describe, expect, it } from "vitest";
import type { FailedWorkRequestsRow, ParkedSignalsForPlannerRow } from "./contract";
import {
  formatFailedWorkRequestsSince,
  formatParkedSignalsForPlannerObservedAt,
  formatParkedSignalsForPlannerParkedAt,
  groupFailedWorkRequests,
  groupParkedSignalsForPlanner,
  orderFailedWorkRequests,
  orderParkedSignalsForPlanner,
} from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const failedWorkRequestsRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as FailedWorkRequestsRow[];
const parkedSignalsForPlannerRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as ParkedSignalsForPlannerRow[];

describe("NeedsAttention presentation", () => {
  it("keeps the order the server sent the FailedWorkRequests rows in", () => {
    expect(orderFailedWorkRequests(failedWorkRequestsRows)).toEqual(failedWorkRequestsRows);
  });

  it("puts the FailedWorkRequests rows in one group with no heading", () => {
    expect(groupFailedWorkRequests(failedWorkRequestsRows)).toEqual([{ key: "", rows: failedWorkRequestsRows }]);
    expect(groupFailedWorkRequests([])).toEqual([]);
  });

  it("writes FailedWorkRequests.since in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatFailedWorkRequestsSince("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("keeps the order the server sent the ParkedSignalsForPlanner rows in", () => {
    expect(orderParkedSignalsForPlanner(parkedSignalsForPlannerRows)).toEqual(parkedSignalsForPlannerRows);
  });

  it("puts the ParkedSignalsForPlanner rows in one group with no heading", () => {
    expect(groupParkedSignalsForPlanner(parkedSignalsForPlannerRows)).toEqual([{ key: "", rows: parkedSignalsForPlannerRows }]);
    expect(groupParkedSignalsForPlanner([])).toEqual([]);
  });

  it("writes ParkedSignalsForPlanner.observedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatParkedSignalsForPlannerObservedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes ParkedSignalsForPlanner.parkedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatParkedSignalsForPlannerParkedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });
});
