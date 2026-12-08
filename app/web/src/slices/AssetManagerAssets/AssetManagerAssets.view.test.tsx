// Created by kairos-factory from strandvig.kairos.yml (slice AssetManagerAssets). This file is yours: the factory
// creates it once and never overwrites it. The tests of present.ts: they pin its default bodies. Change them when you
// change present.ts.
import { describe, expect, it } from "vitest";
import type { AssetsForAssetManagerRow } from "./contract";
import {
  formatAssetDetailForAssetManagerDecommissionedOn,
  formatAssetDetailForAssetManagerRegisteredOn,
  groupAssetsForAssetManager,
  orderAssetsForAssetManager,
} from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const assetsForAssetManagerRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as AssetsForAssetManagerRow[];

describe("AssetManagerAssets presentation", () => {
  it("keeps the order the server sent the AssetsForAssetManager rows in", () => {
    expect(orderAssetsForAssetManager(assetsForAssetManagerRows)).toEqual(assetsForAssetManagerRows);
  });

  it("puts the AssetsForAssetManager rows in one group with no heading", () => {
    expect(groupAssetsForAssetManager(assetsForAssetManagerRows)).toEqual([{ key: "", rows: assetsForAssetManagerRows }]);
    expect(groupAssetsForAssetManager([])).toEqual([]);
  });

  it("writes AssetDetailForAssetManager.registeredOn as the server sent it", () => {
    expect(formatAssetDetailForAssetManagerRegisteredOn("2026-10-20")).toBe("2026-10-20");
  });

  it("writes AssetDetailForAssetManager.decommissionedOn as the server sent it", () => {
    expect(formatAssetDetailForAssetManagerDecommissionedOn("2026-10-20")).toBe("2026-10-20");
    expect(formatAssetDetailForAssetManagerDecommissionedOn(null)).toBe("");
  });
});
