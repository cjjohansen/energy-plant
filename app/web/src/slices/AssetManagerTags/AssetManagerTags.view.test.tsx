// Created by kairos-factory from strandvig.kairos.yml (slice AssetManagerTags). This file is yours: the factory creates
// it once and never overwrites it. The tests of present.ts: they pin its default bodies. Change them when you change
// present.ts.
import { describe, expect, it } from "vitest";
import type { MappedAssetStatusForAssetManagerRow, TagMappingChangesRow, TagsForAssetManagerRow } from "./contract";
import {
  formatTagDetailForAssetManagerConfiguredAt,
  formatTagDetailForAssetManagerMappedAt,
  formatTagDetailForAssetManagerOutOfServiceUnmappedAt,
  formatTagDetailForAssetManagerUnmappedAt,
  formatTagMappingChangesChangedAt,
  groupMappedAssetStatusForAssetManager,
  groupTagMappingChanges,
  groupTagsForAssetManager,
  orderMappedAssetStatusForAssetManager,
  orderTagMappingChanges,
  orderTagsForAssetManager,
} from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const tagsForAssetManagerRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as TagsForAssetManagerRow[];
const mappedAssetStatusForAssetManagerRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as MappedAssetStatusForAssetManagerRow[];
const tagMappingChangesRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as TagMappingChangesRow[];

describe("AssetManagerTags presentation", () => {
  it("keeps the order the server sent the TagsForAssetManager rows in", () => {
    expect(orderTagsForAssetManager(tagsForAssetManagerRows)).toEqual(tagsForAssetManagerRows);
  });

  it("puts the TagsForAssetManager rows in one group with no heading", () => {
    expect(groupTagsForAssetManager(tagsForAssetManagerRows)).toEqual([{ key: "", rows: tagsForAssetManagerRows }]);
    expect(groupTagsForAssetManager([])).toEqual([]);
  });

  it("keeps the order the server sent the MappedAssetStatusForAssetManager rows in", () => {
    expect(orderMappedAssetStatusForAssetManager(mappedAssetStatusForAssetManagerRows)).toEqual(mappedAssetStatusForAssetManagerRows);
  });

  it("puts the MappedAssetStatusForAssetManager rows in one group with no heading", () => {
    expect(groupMappedAssetStatusForAssetManager(mappedAssetStatusForAssetManagerRows)).toEqual([{ key: "", rows: mappedAssetStatusForAssetManagerRows }]);
    expect(groupMappedAssetStatusForAssetManager([])).toEqual([]);
  });

  it("writes TagDetailForAssetManager.configuredAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatTagDetailForAssetManagerConfiguredAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes TagDetailForAssetManager.mappedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatTagDetailForAssetManagerMappedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatTagDetailForAssetManagerMappedAt(null)).toBe("");
  });

  it("writes TagDetailForAssetManager.unmappedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatTagDetailForAssetManagerUnmappedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatTagDetailForAssetManagerUnmappedAt(null)).toBe("");
  });

  it("writes TagDetailForAssetManager.outOfServiceUnmappedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatTagDetailForAssetManagerOutOfServiceUnmappedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatTagDetailForAssetManagerOutOfServiceUnmappedAt(null)).toBe("");
  });

  it("keeps the order the server sent the TagMappingChanges rows in", () => {
    expect(orderTagMappingChanges(tagMappingChangesRows)).toEqual(tagMappingChangesRows);
  });

  it("puts the TagMappingChanges rows in one group with no heading", () => {
    expect(groupTagMappingChanges(tagMappingChangesRows)).toEqual([{ key: "", rows: tagMappingChangesRows }]);
    expect(groupTagMappingChanges([])).toEqual([]);
  });

  it("writes TagMappingChanges.changedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatTagMappingChangesChangedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });
});
