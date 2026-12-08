// Created by kairos-factory from strandvig.kairos.yml (slice MaintenanceKpis). This file is yours: the factory creates
// it once and never overwrites it. The tests of present.ts: they pin its default bodies. Change them when you change
// present.ts.
import { describe, expect, it } from "vitest";
import type { WorkRequestKpiRowsRow } from "./contract";
import {
  formatWorkRequestKpiRowsClosedAt,
  formatWorkRequestKpiRowsObservedAt,
  formatWorkRequestKpiRowsOpenedAt,
  formatWorkRequestKpiRowsWorkOrderCreatedAt,
  groupWorkRequestKpiRows,
  orderWorkRequestKpiRows,
} from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const workRequestKpiRowsRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as WorkRequestKpiRowsRow[];

describe("MaintenanceKpis presentation", () => {
  it("keeps the order the server sent the WorkRequestKpiRows rows in", () => {
    expect(orderWorkRequestKpiRows(workRequestKpiRowsRows)).toEqual(workRequestKpiRowsRows);
  });

  it("puts the WorkRequestKpiRows rows in one group with no heading", () => {
    expect(groupWorkRequestKpiRows(workRequestKpiRowsRows)).toEqual([{ key: "", rows: workRequestKpiRowsRows }]);
    expect(groupWorkRequestKpiRows([])).toEqual([]);
  });

  it("writes WorkRequestKpiRows.observedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatWorkRequestKpiRowsObservedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes WorkRequestKpiRows.openedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatWorkRequestKpiRowsOpenedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes WorkRequestKpiRows.workOrderCreatedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatWorkRequestKpiRowsWorkOrderCreatedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatWorkRequestKpiRowsWorkOrderCreatedAt(null)).toBe("");
  });

  it("writes WorkRequestKpiRows.closedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatWorkRequestKpiRowsClosedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatWorkRequestKpiRowsClosedAt(null)).toBe("");
  });
});
