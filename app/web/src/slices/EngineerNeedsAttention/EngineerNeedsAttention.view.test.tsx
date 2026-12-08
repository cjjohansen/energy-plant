// Created by kairos-factory from strandvig.kairos.yml (slice EngineerNeedsAttention). This file is yours: the factory
// creates it once and never overwrites it. The tests of present.ts: they pin its default bodies. Change them when you
// change present.ts.
import { describe, expect, it } from "vitest";
import type { FailedWorkRequestsForEngineerRow } from "./contract";
import {
  formatFailedWorkRequestsForEngineerSince,
  groupFailedWorkRequestsForEngineer,
  orderFailedWorkRequestsForEngineer,
} from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const failedWorkRequestsForEngineerRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as FailedWorkRequestsForEngineerRow[];

describe("EngineerNeedsAttention presentation", () => {
  it("keeps the order the server sent the FailedWorkRequestsForEngineer rows in", () => {
    expect(orderFailedWorkRequestsForEngineer(failedWorkRequestsForEngineerRows)).toEqual(failedWorkRequestsForEngineerRows);
  });

  it("puts the FailedWorkRequestsForEngineer rows in one group with no heading", () => {
    expect(groupFailedWorkRequestsForEngineer(failedWorkRequestsForEngineerRows)).toEqual([{ key: "", rows: failedWorkRequestsForEngineerRows }]);
    expect(groupFailedWorkRequestsForEngineer([])).toEqual([]);
  });

  it("writes FailedWorkRequestsForEngineer.since in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatFailedWorkRequestsForEngineerSince("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });
});
