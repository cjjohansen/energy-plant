// Created by kairos-factory from strandvig.kairos.yml (slice TagsWaitingForAnAsset). This file is yours: the factory
// creates it once and never overwrites it. The tests of present.ts: they pin its default bodies. Change them when you
// change present.ts.
import { describe, expect, it } from "vitest";
import type { TagsWithoutAssetRow } from "./contract";
import { formatTagsWithoutAssetWaitingSince, groupTagsWithoutAsset, orderTagsWithoutAsset } from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const tagsWithoutAssetRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as TagsWithoutAssetRow[];

describe("TagsWaitingForAnAsset presentation", () => {
  it("keeps the order the server sent the TagsWithoutAsset rows in", () => {
    expect(orderTagsWithoutAsset(tagsWithoutAssetRows)).toEqual(tagsWithoutAssetRows);
  });

  it("puts the TagsWithoutAsset rows in one group with no heading", () => {
    expect(groupTagsWithoutAsset(tagsWithoutAssetRows)).toEqual([{ key: "", rows: tagsWithoutAssetRows }]);
    expect(groupTagsWithoutAsset([])).toEqual([]);
  });

  it("writes TagsWithoutAsset.waitingSince in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatTagsWithoutAssetWaitingSince("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });
});
