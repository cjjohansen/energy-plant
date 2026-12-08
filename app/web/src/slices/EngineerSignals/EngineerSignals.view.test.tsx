// Created by kairos-factory from strandvig.kairos.yml (slice EngineerSignals). This file is yours: the factory creates
// it once and never overwrites it. The tests of present.ts: they pin its default bodies. Change them when you change
// present.ts.
import { describe, expect, it } from "vitest";
import type { SignalsForEngineerRow } from "./contract";
import {
  formatSignalDetailForEngineerObservedAt,
  formatSignalDetailForEngineerReceivedAt,
  formatSignalDetailForEngineerReturnedToNormalAt,
  formatSignalsForEngineerObservedAt,
  groupSignalsForEngineer,
  orderSignalsForEngineer,
} from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const signalsForEngineerRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as SignalsForEngineerRow[];

describe("EngineerSignals presentation", () => {
  it("keeps the order the server sent the SignalsForEngineer rows in", () => {
    expect(orderSignalsForEngineer(signalsForEngineerRows)).toEqual(signalsForEngineerRows);
  });

  it("puts the SignalsForEngineer rows in one group with no heading", () => {
    expect(groupSignalsForEngineer(signalsForEngineerRows)).toEqual([{ key: "", rows: signalsForEngineerRows }]);
    expect(groupSignalsForEngineer([])).toEqual([]);
  });

  it("writes SignalsForEngineer.observedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatSignalsForEngineerObservedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes SignalDetailForEngineer.observedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatSignalDetailForEngineerObservedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes SignalDetailForEngineer.receivedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatSignalDetailForEngineerReceivedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes SignalDetailForEngineer.returnedToNormalAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatSignalDetailForEngineerReturnedToNormalAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatSignalDetailForEngineerReturnedToNormalAt(null)).toBe("");
  });
});
