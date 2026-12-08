// Created by kairos-factory from strandvig.kairos.yml (slice MaintenanceSignals). This file is yours: the factory
// creates it once and never overwrites it. The tests of present.ts: they pin its default bodies. Change them when you
// change present.ts.
import { describe, expect, it } from "vitest";
import type { SignalsRow } from "./contract";
import {
  formatSignalDetailObservedAt,
  formatSignalDetailReceivedAt,
  formatSignalDetailReturnedToNormalAt,
  formatSignalsObservedAt,
  groupSignals,
  orderSignals,
} from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const signalsRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as SignalsRow[];

describe("MaintenanceSignals presentation", () => {
  it("keeps the order the server sent the Signals rows in", () => {
    expect(orderSignals(signalsRows)).toEqual(signalsRows);
  });

  it("puts the Signals rows in one group with no heading", () => {
    expect(groupSignals(signalsRows)).toEqual([{ key: "", rows: signalsRows }]);
    expect(groupSignals([])).toEqual([]);
  });

  it("writes Signals.observedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatSignalsObservedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes SignalDetail.observedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatSignalDetailObservedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes SignalDetail.receivedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatSignalDetailReceivedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes SignalDetail.returnedToNormalAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatSignalDetailReturnedToNormalAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatSignalDetailReturnedToNormalAt(null)).toBe("");
  });
});
