// Created by kairos-factory from strandvig.kairos.yml (slice WorkRequestsOpenedPerDay). This file is yours: the factory
// creates it once and never overwrites it. The tests of present.ts: they pin its default bodies. Change them when you
// change present.ts.
import { describe, expect, it } from "vitest";
import type { WorkRequestsPerDayRow } from "./contract";
import { formatWorkRequestsPerDayOpenedOn, groupWorkRequestsPerDay, orderWorkRequestsPerDay } from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const workRequestsPerDayRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as WorkRequestsPerDayRow[];

describe("WorkRequestsOpenedPerDay presentation", () => {
  it("keeps the order the server sent the WorkRequestsPerDay rows in", () => {
    expect(orderWorkRequestsPerDay(workRequestsPerDayRows)).toEqual(workRequestsPerDayRows);
  });

  it("puts the WorkRequestsPerDay rows in one group with no heading", () => {
    expect(groupWorkRequestsPerDay(workRequestsPerDayRows)).toEqual([{ key: "", rows: workRequestsPerDayRows }]);
    expect(groupWorkRequestsPerDay([])).toEqual([]);
  });

  it("writes WorkRequestsPerDay.openedOn as the server sent it", () => {
    expect(formatWorkRequestsPerDayOpenedOn("2026-10-20")).toBe("2026-10-20");
  });
});
