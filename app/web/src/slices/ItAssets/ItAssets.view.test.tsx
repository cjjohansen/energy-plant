// Created by kairos-factory from strandvig.kairos.yml (slice ItAssets). This file is yours: the factory creates it once
// and never overwrites it. The tests of present.ts: they pin its default bodies. Change them when you change
// present.ts.
import { describe, expect, it } from "vitest";
import type { AssetsRow } from "./contract";
import { formatAssetDetailDecommissionedOn, formatAssetDetailRegisteredOn, groupAssets, orderAssets } from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const assetsRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as AssetsRow[];

describe("ItAssets presentation", () => {
  it("keeps the order the server sent the Assets rows in", () => {
    expect(orderAssets(assetsRows)).toEqual(assetsRows);
  });

  it("puts the Assets rows in one group with no heading", () => {
    expect(groupAssets(assetsRows)).toEqual([{ key: "", rows: assetsRows }]);
    expect(groupAssets([])).toEqual([]);
  });

  it("writes AssetDetail.registeredOn as the server sent it", () => {
    expect(formatAssetDetailRegisteredOn("2026-10-20")).toBe("2026-10-20");
  });

  it("writes AssetDetail.decommissionedOn as the server sent it", () => {
    expect(formatAssetDetailDecommissionedOn("2026-10-20")).toBe("2026-10-20");
    expect(formatAssetDetailDecommissionedOn(null)).toBe("");
  });
});
