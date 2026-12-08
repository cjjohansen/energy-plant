// Created by kairos-factory from strandvig.kairos.yml (slice EngineerAssetMappingChanges). This file is yours: the
// factory creates it once and never overwrites it. The tests of present.ts: they pin its default bodies. Change them
// when you change present.ts.
import { describe, expect, it } from "vitest";
import type { MappingChangesOfAssetsForEngineerRow } from "./contract";
import {
  formatMappingChangesOfAssetsForEngineerChangedAt,
  groupMappingChangesOfAssetsForEngineer,
  orderMappingChangesOfAssetsForEngineer,
} from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const mappingChangesOfAssetsForEngineerRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as MappingChangesOfAssetsForEngineerRow[];

describe("EngineerAssetMappingChanges presentation", () => {
  it("keeps the order the server sent the MappingChangesOfAssetsForEngineer rows in", () => {
    expect(orderMappingChangesOfAssetsForEngineer(mappingChangesOfAssetsForEngineerRows)).toEqual(mappingChangesOfAssetsForEngineerRows);
  });

  it("puts the MappingChangesOfAssetsForEngineer rows in one group with no heading", () => {
    expect(groupMappingChangesOfAssetsForEngineer(mappingChangesOfAssetsForEngineerRows)).toEqual([{ key: "", rows: mappingChangesOfAssetsForEngineerRows }]);
    expect(groupMappingChangesOfAssetsForEngineer([])).toEqual([]);
  });

  it("writes MappingChangesOfAssetsForEngineer.changedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatMappingChangesOfAssetsForEngineerChangedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });
});
