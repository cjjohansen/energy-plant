// Created by kairos-factory from strandvig.kairos.yml (slice AssetMappingChanges). This file is yours: the factory
// creates it once and never overwrites it. The tests of present.ts: they pin its default bodies. Change them when you
// change present.ts.
import { describe, expect, it } from "vitest";
import type { MappingChangesOfAssetsRow } from "./contract";
import {
  formatMappingChangesOfAssetsChangedAt,
  groupMappingChangesOfAssets,
  orderMappingChangesOfAssets,
} from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const mappingChangesOfAssetsRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as MappingChangesOfAssetsRow[];

describe("AssetMappingChanges presentation", () => {
  it("keeps the order the server sent the MappingChangesOfAssets rows in", () => {
    expect(orderMappingChangesOfAssets(mappingChangesOfAssetsRows)).toEqual(mappingChangesOfAssetsRows);
  });

  it("puts the MappingChangesOfAssets rows in one group with no heading", () => {
    expect(groupMappingChangesOfAssets(mappingChangesOfAssetsRows)).toEqual([{ key: "", rows: mappingChangesOfAssetsRows }]);
    expect(groupMappingChangesOfAssets([])).toEqual([]);
  });

  it("writes MappingChangesOfAssets.changedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatMappingChangesOfAssetsChangedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });
});
