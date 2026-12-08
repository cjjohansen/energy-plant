// Created by kairos-factory from strandvig.kairos.yml (slice WorkRequests). This file is yours: the factory creates it
// once and never overwrites it. The tests of present.ts: they pin its default bodies. Change them when you change
// present.ts.
import { describe, expect, it } from "vitest";
import type { WorkRequestRowsRow } from "./contract";
import {
  formatWorkRequestDetailErpClosedAt,
  formatWorkRequestDetailLastJoinedAt,
  formatWorkRequestDetailObservedAt,
  formatWorkRequestDetailOpenedAt,
  formatWorkRequestDetailReturnedToNormalAt,
  formatWorkRequestRowsOpenedAt,
  formatWorkRequestRowsReturnedToNormalAt,
  groupWorkRequestRows,
  orderWorkRequestRows,
} from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const workRequestRowsRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as WorkRequestRowsRow[];

describe("WorkRequests presentation", () => {
  it("keeps the order the server sent the WorkRequestRows rows in", () => {
    expect(orderWorkRequestRows(workRequestRowsRows)).toEqual(workRequestRowsRows);
  });

  it("puts the WorkRequestRows rows in one group with no heading", () => {
    expect(groupWorkRequestRows(workRequestRowsRows)).toEqual([{ key: "", rows: workRequestRowsRows }]);
    expect(groupWorkRequestRows([])).toEqual([]);
  });

  it("writes WorkRequestRows.openedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatWorkRequestRowsOpenedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes WorkRequestRows.returnedToNormalAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatWorkRequestRowsReturnedToNormalAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatWorkRequestRowsReturnedToNormalAt(null)).toBe("");
  });

  it("writes WorkRequestDetail.observedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatWorkRequestDetailObservedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes WorkRequestDetail.openedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatWorkRequestDetailOpenedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes WorkRequestDetail.erpClosedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatWorkRequestDetailErpClosedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatWorkRequestDetailErpClosedAt(null)).toBe("");
  });

  it("writes WorkRequestDetail.returnedToNormalAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatWorkRequestDetailReturnedToNormalAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatWorkRequestDetailReturnedToNormalAt(null)).toBe("");
  });

  it("writes WorkRequestDetail.lastJoinedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatWorkRequestDetailLastJoinedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatWorkRequestDetailLastJoinedAt(null)).toBe("");
  });
});
