// Created by kairos-factory from strandvig.kairos.yml (slice PlannerAssets). This file is yours: the factory creates it
// once and never overwrites it. The tests of present.ts: they pin its default bodies. Change them when you change
// present.ts.
import { describe, expect, it } from "vitest";
import type { AssetsForPlannerRow } from "./contract";
import {
  formatAssetDetailForPlannerDecommissionedOn,
  formatAssetDetailForPlannerRegisteredOn,
  groupAssetsForPlanner,
  orderAssetsForPlanner,
} from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const assetsForPlannerRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as AssetsForPlannerRow[];

describe("PlannerAssets presentation", () => {
  it("keeps the order the server sent the AssetsForPlanner rows in", () => {
    expect(orderAssetsForPlanner(assetsForPlannerRows)).toEqual(assetsForPlannerRows);
  });

  it("puts the AssetsForPlanner rows in one group with no heading", () => {
    expect(groupAssetsForPlanner(assetsForPlannerRows)).toEqual([{ key: "", rows: assetsForPlannerRows }]);
    expect(groupAssetsForPlanner([])).toEqual([]);
  });

  it("writes AssetDetailForPlanner.registeredOn as the server sent it", () => {
    expect(formatAssetDetailForPlannerRegisteredOn("2026-10-20")).toBe("2026-10-20");
  });

  it("writes AssetDetailForPlanner.decommissionedOn as the server sent it", () => {
    expect(formatAssetDetailForPlannerDecommissionedOn("2026-10-20")).toBe("2026-10-20");
    expect(formatAssetDetailForPlannerDecommissionedOn(null)).toBe("");
  });
});
