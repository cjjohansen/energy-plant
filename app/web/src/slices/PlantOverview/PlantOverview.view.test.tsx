// Created by kairos-factory from strandvig.kairos.yml (slice PlantOverview). This file is yours: the factory creates it
// once and never overwrites it. The tests of present.ts: they pin its default bodies. Change them when you change
// present.ts.
import { describe, expect, it } from "vitest";
import type { AssetTreeRow, PlantsRow } from "./contract";
import { formatPlantDetailKnownAt, groupAssetTree, groupPlants, orderAssetTree, orderPlants } from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const plantsRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as PlantsRow[];
const assetTreeRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as AssetTreeRow[];

describe("PlantOverview presentation", () => {
  it("keeps the order the server sent the Plants rows in", () => {
    expect(orderPlants(plantsRows)).toEqual(plantsRows);
  });

  it("puts the Plants rows in one group with no heading", () => {
    expect(groupPlants(plantsRows)).toEqual([{ key: "", rows: plantsRows }]);
    expect(groupPlants([])).toEqual([]);
  });

  it("writes PlantDetail.knownAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatPlantDetailKnownAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("keeps the order the server sent the AssetTree rows in", () => {
    expect(orderAssetTree(assetTreeRows)).toEqual(assetTreeRows);
  });

  it("puts the AssetTree rows in one group with no heading", () => {
    expect(groupAssetTree(assetTreeRows)).toEqual([{ key: "", rows: assetTreeRows }]);
    expect(groupAssetTree([])).toEqual([]);
  });
});
