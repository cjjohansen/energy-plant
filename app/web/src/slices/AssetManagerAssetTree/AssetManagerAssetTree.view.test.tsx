// Created by kairos-factory from strandvig.kairos.yml (slice AssetManagerAssetTree). This file is yours: the factory
// creates it once and never overwrites it. The tests of present.ts: they pin its default bodies. Change them when you
// change present.ts.
import { describe, expect, it } from "vitest";
import type { AssetTreeForAssetManagerRow } from "./contract";
import { groupAssetTreeForAssetManager, orderAssetTreeForAssetManager } from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const assetTreeForAssetManagerRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as AssetTreeForAssetManagerRow[];

describe("AssetManagerAssetTree presentation", () => {
  it("keeps the order the server sent the AssetTreeForAssetManager rows in", () => {
    expect(orderAssetTreeForAssetManager(assetTreeForAssetManagerRows)).toEqual(assetTreeForAssetManagerRows);
  });

  it("puts the AssetTreeForAssetManager rows in one group with no heading", () => {
    expect(groupAssetTreeForAssetManager(assetTreeForAssetManagerRows)).toEqual([{ key: "", rows: assetTreeForAssetManagerRows }]);
    expect(groupAssetTreeForAssetManager([])).toEqual([]);
  });
});
