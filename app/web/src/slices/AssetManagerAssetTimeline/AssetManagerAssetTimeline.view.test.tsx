// Created by kairos-factory from strandvig.kairos.yml (slice AssetManagerAssetTimeline). This file is yours: the
// factory creates it once and never overwrites it. The tests of present.ts: they pin its default bodies. Change them
// when you change present.ts.
import { describe, expect, it } from "vitest";
import type { AssetSignalsForAssetManagerRow, AssetWorkRequestStepsForAssetManagerRow } from "./contract";
import {
  formatAssetSignalsForAssetManagerObservedAt,
  formatAssetSignalsForAssetManagerReturnedToNormalAt,
  formatAssetSignalsForAssetManagerTriagedAt,
  formatAssetWorkRequestStepsForAssetManagerClosedAt,
  formatAssetWorkRequestStepsForAssetManagerDeclinedAt,
  formatAssetWorkRequestStepsForAssetManagerFailedAt,
  formatAssetWorkRequestStepsForAssetManagerObservedAt,
  formatAssetWorkRequestStepsForAssetManagerOpenedAt,
  formatAssetWorkRequestStepsForAssetManagerRetriedAt,
  formatAssetWorkRequestStepsForAssetManagerSentAgainAt,
  formatAssetWorkRequestStepsForAssetManagerSentThirdTimeAt,
  formatAssetWorkRequestStepsForAssetManagerWithdrawnAt,
  formatAssetWorkRequestStepsForAssetManagerWorkOrderCreatedAt,
  groupAssetSignalsForAssetManager,
  groupAssetWorkRequestStepsForAssetManager,
  orderAssetSignalsForAssetManager,
  orderAssetWorkRequestStepsForAssetManager,
} from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const assetWorkRequestStepsForAssetManagerRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as AssetWorkRequestStepsForAssetManagerRow[];
const assetSignalsForAssetManagerRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as AssetSignalsForAssetManagerRow[];

describe("AssetManagerAssetTimeline presentation", () => {
  it("keeps the order the server sent the AssetWorkRequestStepsForAssetManager rows in", () => {
    expect(orderAssetWorkRequestStepsForAssetManager(assetWorkRequestStepsForAssetManagerRows)).toEqual(assetWorkRequestStepsForAssetManagerRows);
  });

  it("puts the AssetWorkRequestStepsForAssetManager rows in one group with no heading", () => {
    expect(groupAssetWorkRequestStepsForAssetManager(assetWorkRequestStepsForAssetManagerRows)).toEqual([{ key: "", rows: assetWorkRequestStepsForAssetManagerRows }]);
    expect(groupAssetWorkRequestStepsForAssetManager([])).toEqual([]);
  });

  it("writes AssetWorkRequestStepsForAssetManager.observedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsForAssetManagerObservedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes AssetWorkRequestStepsForAssetManager.openedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsForAssetManagerOpenedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes AssetWorkRequestStepsForAssetManager.workOrderCreatedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsForAssetManagerWorkOrderCreatedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetWorkRequestStepsForAssetManagerWorkOrderCreatedAt(null)).toBe("");
  });

  it("writes AssetWorkRequestStepsForAssetManager.sentAgainAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsForAssetManagerSentAgainAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetWorkRequestStepsForAssetManagerSentAgainAt(null)).toBe("");
  });

  it("writes AssetWorkRequestStepsForAssetManager.sentThirdTimeAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsForAssetManagerSentThirdTimeAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetWorkRequestStepsForAssetManagerSentThirdTimeAt(null)).toBe("");
  });

  it("writes AssetWorkRequestStepsForAssetManager.failedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsForAssetManagerFailedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetWorkRequestStepsForAssetManagerFailedAt(null)).toBe("");
  });

  it("writes AssetWorkRequestStepsForAssetManager.declinedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsForAssetManagerDeclinedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetWorkRequestStepsForAssetManagerDeclinedAt(null)).toBe("");
  });

  it("writes AssetWorkRequestStepsForAssetManager.retriedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsForAssetManagerRetriedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetWorkRequestStepsForAssetManagerRetriedAt(null)).toBe("");
  });

  it("writes AssetWorkRequestStepsForAssetManager.withdrawnAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsForAssetManagerWithdrawnAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetWorkRequestStepsForAssetManagerWithdrawnAt(null)).toBe("");
  });

  it("writes AssetWorkRequestStepsForAssetManager.closedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsForAssetManagerClosedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetWorkRequestStepsForAssetManagerClosedAt(null)).toBe("");
  });

  it("keeps the order the server sent the AssetSignalsForAssetManager rows in", () => {
    expect(orderAssetSignalsForAssetManager(assetSignalsForAssetManagerRows)).toEqual(assetSignalsForAssetManagerRows);
  });

  it("puts the AssetSignalsForAssetManager rows in one group with no heading", () => {
    expect(groupAssetSignalsForAssetManager(assetSignalsForAssetManagerRows)).toEqual([{ key: "", rows: assetSignalsForAssetManagerRows }]);
    expect(groupAssetSignalsForAssetManager([])).toEqual([]);
  });

  it("writes AssetSignalsForAssetManager.triagedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetSignalsForAssetManagerTriagedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes AssetSignalsForAssetManager.observedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetSignalsForAssetManagerObservedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetSignalsForAssetManagerObservedAt(null)).toBe("");
  });

  it("writes AssetSignalsForAssetManager.returnedToNormalAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetSignalsForAssetManagerReturnedToNormalAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetSignalsForAssetManagerReturnedToNormalAt(null)).toBe("");
  });
});
