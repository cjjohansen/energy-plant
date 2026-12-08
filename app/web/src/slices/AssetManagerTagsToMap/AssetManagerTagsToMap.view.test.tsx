// Created by kairos-factory from strandvig.kairos.yml (slice AssetManagerTagsToMap). This file is yours: the factory
// creates it once and never overwrites it. The tests of present.ts: they pin its default bodies. Change them when you
// change present.ts.
import { describe, expect, it } from "vitest";
import type { TagsWithoutAssetForAssetManagerRow } from "./contract";
import {
  formatTagsWithoutAssetForAssetManagerWaitingSince,
  groupTagsWithoutAssetForAssetManager,
  orderTagsWithoutAssetForAssetManager,
} from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const tagsWithoutAssetForAssetManagerRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as TagsWithoutAssetForAssetManagerRow[];

describe("AssetManagerTagsToMap presentation", () => {
  it("keeps the order the server sent the TagsWithoutAssetForAssetManager rows in", () => {
    expect(orderTagsWithoutAssetForAssetManager(tagsWithoutAssetForAssetManagerRows)).toEqual(tagsWithoutAssetForAssetManagerRows);
  });

  it("puts the TagsWithoutAssetForAssetManager rows in one group with no heading", () => {
    expect(groupTagsWithoutAssetForAssetManager(tagsWithoutAssetForAssetManagerRows)).toEqual([{ key: "", rows: tagsWithoutAssetForAssetManagerRows }]);
    expect(groupTagsWithoutAssetForAssetManager([])).toEqual([]);
  });

  it("writes TagsWithoutAssetForAssetManager.waitingSince in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatTagsWithoutAssetForAssetManagerWaitingSince("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });
});
