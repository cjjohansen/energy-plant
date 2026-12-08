// Created by kairos-factory from strandvig.kairos.yml (slice ParkedSignalList). This file is yours: the factory creates
// it once and never overwrites it. The tests of present.ts: they pin its default bodies. Change them when you change
// present.ts.
import { describe, expect, it } from "vitest";
import type { ParkedSignalsRow } from "./contract";
import {
  formatParkedSignalsObservedAt,
  formatParkedSignalsParkedAt,
  groupParkedSignals,
  orderParkedSignals,
} from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const parkedSignalsRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as ParkedSignalsRow[];

describe("ParkedSignalList presentation", () => {
  it("keeps the order the server sent the ParkedSignals rows in", () => {
    expect(orderParkedSignals(parkedSignalsRows)).toEqual(parkedSignalsRows);
  });

  it("puts the ParkedSignals rows in one group with no heading", () => {
    expect(groupParkedSignals(parkedSignalsRows)).toEqual([{ key: "", rows: parkedSignalsRows }]);
    expect(groupParkedSignals([])).toEqual([]);
  });

  it("writes ParkedSignals.observedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatParkedSignalsObservedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes ParkedSignals.parkedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatParkedSignalsParkedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });
});
