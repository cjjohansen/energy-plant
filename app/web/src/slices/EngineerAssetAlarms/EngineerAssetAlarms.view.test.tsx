// Created by kairos-factory from strandvig.kairos.yml (slice EngineerAssetAlarms). This file is yours: the factory
// creates it once and never overwrites it. The tests of present.ts: they pin its default bodies. Change them when you
// change present.ts.
import { describe, expect, it } from "vitest";
import type { AssetAlarmStatusForEngineerRow } from "./contract";
import { groupAssetAlarmStatusForEngineer, orderAssetAlarmStatusForEngineer } from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const assetAlarmStatusForEngineerRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as AssetAlarmStatusForEngineerRow[];

describe("EngineerAssetAlarms presentation", () => {
  it("keeps the order the server sent the AssetAlarmStatusForEngineer rows in", () => {
    expect(orderAssetAlarmStatusForEngineer(assetAlarmStatusForEngineerRows)).toEqual(assetAlarmStatusForEngineerRows);
  });

  it("puts the AssetAlarmStatusForEngineer rows in one group with no heading", () => {
    expect(groupAssetAlarmStatusForEngineer(assetAlarmStatusForEngineerRows)).toEqual([{ key: "", rows: assetAlarmStatusForEngineerRows }]);
    expect(groupAssetAlarmStatusForEngineer([])).toEqual([]);
  });
});
