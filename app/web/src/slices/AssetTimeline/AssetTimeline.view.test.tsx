// Created by kairos-factory from strandvig.kairos.yml (slice AssetTimeline). This file is yours: the factory creates it
// once and never overwrites it. The tests of present.ts: they pin its default bodies. Change them when you change
// present.ts.
import { describe, expect, it } from "vitest";
import type { AssetSignalsRow, AssetWorkRequestStepsRow } from "./contract";
import {
  formatAssetSignalsObservedAt,
  formatAssetSignalsReturnedToNormalAt,
  formatAssetSignalsTriagedAt,
  formatAssetWorkRequestStepsClosedAt,
  formatAssetWorkRequestStepsDeclinedAt,
  formatAssetWorkRequestStepsFailedAt,
  formatAssetWorkRequestStepsObservedAt,
  formatAssetWorkRequestStepsOpenedAt,
  formatAssetWorkRequestStepsRetriedAt,
  formatAssetWorkRequestStepsSentAgainAt,
  formatAssetWorkRequestStepsSentThirdTimeAt,
  formatAssetWorkRequestStepsWithdrawnAt,
  formatAssetWorkRequestStepsWorkOrderCreatedAt,
  groupAssetSignals,
  groupAssetWorkRequestSteps,
  orderAssetSignals,
  orderAssetWorkRequestSteps,
} from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const assetWorkRequestStepsRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as AssetWorkRequestStepsRow[];
const assetSignalsRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as AssetSignalsRow[];

describe("AssetTimeline presentation", () => {
  it("keeps the order the server sent the AssetWorkRequestSteps rows in", () => {
    expect(orderAssetWorkRequestSteps(assetWorkRequestStepsRows)).toEqual(assetWorkRequestStepsRows);
  });

  it("puts the AssetWorkRequestSteps rows in one group with no heading", () => {
    expect(groupAssetWorkRequestSteps(assetWorkRequestStepsRows)).toEqual([{ key: "", rows: assetWorkRequestStepsRows }]);
    expect(groupAssetWorkRequestSteps([])).toEqual([]);
  });

  it("writes AssetWorkRequestSteps.observedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsObservedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes AssetWorkRequestSteps.openedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsOpenedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes AssetWorkRequestSteps.workOrderCreatedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsWorkOrderCreatedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetWorkRequestStepsWorkOrderCreatedAt(null)).toBe("");
  });

  it("writes AssetWorkRequestSteps.sentAgainAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsSentAgainAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetWorkRequestStepsSentAgainAt(null)).toBe("");
  });

  it("writes AssetWorkRequestSteps.sentThirdTimeAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsSentThirdTimeAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetWorkRequestStepsSentThirdTimeAt(null)).toBe("");
  });

  it("writes AssetWorkRequestSteps.failedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsFailedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetWorkRequestStepsFailedAt(null)).toBe("");
  });

  it("writes AssetWorkRequestSteps.declinedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsDeclinedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetWorkRequestStepsDeclinedAt(null)).toBe("");
  });

  it("writes AssetWorkRequestSteps.retriedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsRetriedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetWorkRequestStepsRetriedAt(null)).toBe("");
  });

  it("writes AssetWorkRequestSteps.withdrawnAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsWithdrawnAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetWorkRequestStepsWithdrawnAt(null)).toBe("");
  });

  it("writes AssetWorkRequestSteps.closedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsClosedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetWorkRequestStepsClosedAt(null)).toBe("");
  });

  it("keeps the order the server sent the AssetSignals rows in", () => {
    expect(orderAssetSignals(assetSignalsRows)).toEqual(assetSignalsRows);
  });

  it("puts the AssetSignals rows in one group with no heading", () => {
    expect(groupAssetSignals(assetSignalsRows)).toEqual([{ key: "", rows: assetSignalsRows }]);
    expect(groupAssetSignals([])).toEqual([]);
  });

  it("writes AssetSignals.triagedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetSignalsTriagedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes AssetSignals.observedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetSignalsObservedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetSignalsObservedAt(null)).toBe("");
  });

  it("writes AssetSignals.returnedToNormalAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetSignalsReturnedToNormalAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetSignalsReturnedToNormalAt(null)).toBe("");
  });
});
