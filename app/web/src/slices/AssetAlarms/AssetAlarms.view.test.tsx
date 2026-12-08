// Created by kairos-factory from strandvig.kairos.yml (slice AssetAlarms). This file is yours: the factory creates it
// once and never overwrites it. The tests of present.ts: they pin its default bodies. Change them when you change
// present.ts.
import { describe, expect, it } from "vitest";
import type { AssetAlarmStatusRow } from "./contract";
import { groupAssetAlarmStatus, orderAssetAlarmStatus } from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const assetAlarmStatusRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as AssetAlarmStatusRow[];

describe("AssetAlarms presentation", () => {
  it("keeps the order the server sent the AssetAlarmStatus rows in", () => {
    expect(orderAssetAlarmStatus(assetAlarmStatusRows)).toEqual(assetAlarmStatusRows);
  });

  it("puts the AssetAlarmStatus rows in one group with no heading", () => {
    expect(groupAssetAlarmStatus(assetAlarmStatusRows)).toEqual([{ key: "", rows: assetAlarmStatusRows }]);
    expect(groupAssetAlarmStatus([])).toEqual([]);
  });
});
