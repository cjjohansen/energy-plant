// Created by kairos-factory from strandvig.kairos.yml (slice EngineerAssetTimeline). This file is yours: the factory
// creates it once and never overwrites it. The tests of present.ts: they pin its default bodies. Change them when you
// change present.ts.
import { describe, expect, it } from "vitest";
import type { AssetSignalsForEngineerRow, AssetWorkRequestStepsForEngineerRow } from "./contract";
import {
  formatAssetSignalsForEngineerObservedAt,
  formatAssetSignalsForEngineerReturnedToNormalAt,
  formatAssetSignalsForEngineerTriagedAt,
  formatAssetWorkRequestStepsForEngineerClosedAt,
  formatAssetWorkRequestStepsForEngineerDeclinedAt,
  formatAssetWorkRequestStepsForEngineerFailedAt,
  formatAssetWorkRequestStepsForEngineerObservedAt,
  formatAssetWorkRequestStepsForEngineerOpenedAt,
  formatAssetWorkRequestStepsForEngineerRetriedAt,
  formatAssetWorkRequestStepsForEngineerSentAgainAt,
  formatAssetWorkRequestStepsForEngineerSentThirdTimeAt,
  formatAssetWorkRequestStepsForEngineerWithdrawnAt,
  formatAssetWorkRequestStepsForEngineerWorkOrderCreatedAt,
  groupAssetSignalsForEngineer,
  groupAssetWorkRequestStepsForEngineer,
  orderAssetSignalsForEngineer,
  orderAssetWorkRequestStepsForEngineer,
} from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const assetWorkRequestStepsForEngineerRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as AssetWorkRequestStepsForEngineerRow[];
const assetSignalsForEngineerRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as AssetSignalsForEngineerRow[];

describe("EngineerAssetTimeline presentation", () => {
  it("keeps the order the server sent the AssetWorkRequestStepsForEngineer rows in", () => {
    expect(orderAssetWorkRequestStepsForEngineer(assetWorkRequestStepsForEngineerRows)).toEqual(assetWorkRequestStepsForEngineerRows);
  });

  it("puts the AssetWorkRequestStepsForEngineer rows in one group with no heading", () => {
    expect(groupAssetWorkRequestStepsForEngineer(assetWorkRequestStepsForEngineerRows)).toEqual([{ key: "", rows: assetWorkRequestStepsForEngineerRows }]);
    expect(groupAssetWorkRequestStepsForEngineer([])).toEqual([]);
  });

  it("writes AssetWorkRequestStepsForEngineer.observedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsForEngineerObservedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes AssetWorkRequestStepsForEngineer.openedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsForEngineerOpenedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes AssetWorkRequestStepsForEngineer.workOrderCreatedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsForEngineerWorkOrderCreatedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetWorkRequestStepsForEngineerWorkOrderCreatedAt(null)).toBe("");
  });

  it("writes AssetWorkRequestStepsForEngineer.sentAgainAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsForEngineerSentAgainAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetWorkRequestStepsForEngineerSentAgainAt(null)).toBe("");
  });

  it("writes AssetWorkRequestStepsForEngineer.sentThirdTimeAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsForEngineerSentThirdTimeAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetWorkRequestStepsForEngineerSentThirdTimeAt(null)).toBe("");
  });

  it("writes AssetWorkRequestStepsForEngineer.failedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsForEngineerFailedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetWorkRequestStepsForEngineerFailedAt(null)).toBe("");
  });

  it("writes AssetWorkRequestStepsForEngineer.declinedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsForEngineerDeclinedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetWorkRequestStepsForEngineerDeclinedAt(null)).toBe("");
  });

  it("writes AssetWorkRequestStepsForEngineer.retriedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsForEngineerRetriedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetWorkRequestStepsForEngineerRetriedAt(null)).toBe("");
  });

  it("writes AssetWorkRequestStepsForEngineer.withdrawnAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsForEngineerWithdrawnAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetWorkRequestStepsForEngineerWithdrawnAt(null)).toBe("");
  });

  it("writes AssetWorkRequestStepsForEngineer.closedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetWorkRequestStepsForEngineerClosedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetWorkRequestStepsForEngineerClosedAt(null)).toBe("");
  });

  it("keeps the order the server sent the AssetSignalsForEngineer rows in", () => {
    expect(orderAssetSignalsForEngineer(assetSignalsForEngineerRows)).toEqual(assetSignalsForEngineerRows);
  });

  it("puts the AssetSignalsForEngineer rows in one group with no heading", () => {
    expect(groupAssetSignalsForEngineer(assetSignalsForEngineerRows)).toEqual([{ key: "", rows: assetSignalsForEngineerRows }]);
    expect(groupAssetSignalsForEngineer([])).toEqual([]);
  });

  it("writes AssetSignalsForEngineer.triagedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetSignalsForEngineerTriagedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes AssetSignalsForEngineer.observedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetSignalsForEngineerObservedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetSignalsForEngineerObservedAt(null)).toBe("");
  });

  it("writes AssetSignalsForEngineer.returnedToNormalAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatAssetSignalsForEngineerReturnedToNormalAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatAssetSignalsForEngineerReturnedToNormalAt(null)).toBe("");
  });
});
