// Created by kairos-factory from strandvig.kairos.yml (slice OtTags). This file is yours: the factory creates it once
// and never overwrites it. The tests of present.ts: they pin its default bodies. Change them when you change
// present.ts.
import { describe, expect, it } from "vitest";
import type { MappedAssetStatusRow, TagsRow } from "./contract";
import {
  formatTagDetailConfiguredAt,
  formatTagDetailMappedAt,
  formatTagDetailOutOfServiceUnmappedAt,
  formatTagDetailUnmappedAt,
  groupMappedAssetStatus,
  groupTags,
  orderMappedAssetStatus,
  orderTags,
} from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const tagsRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as TagsRow[];
const mappedAssetStatusRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as MappedAssetStatusRow[];

describe("OtTags presentation", () => {
  it("keeps the order the server sent the Tags rows in", () => {
    expect(orderTags(tagsRows)).toEqual(tagsRows);
  });

  it("puts the Tags rows in one group with no heading", () => {
    expect(groupTags(tagsRows)).toEqual([{ key: "", rows: tagsRows }]);
    expect(groupTags([])).toEqual([]);
  });

  it("keeps the order the server sent the MappedAssetStatus rows in", () => {
    expect(orderMappedAssetStatus(mappedAssetStatusRows)).toEqual(mappedAssetStatusRows);
  });

  it("puts the MappedAssetStatus rows in one group with no heading", () => {
    expect(groupMappedAssetStatus(mappedAssetStatusRows)).toEqual([{ key: "", rows: mappedAssetStatusRows }]);
    expect(groupMappedAssetStatus([])).toEqual([]);
  });

  it("writes TagDetail.configuredAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatTagDetailConfiguredAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes TagDetail.mappedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatTagDetailMappedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatTagDetailMappedAt(null)).toBe("");
  });

  it("writes TagDetail.unmappedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatTagDetailUnmappedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatTagDetailUnmappedAt(null)).toBe("");
  });

  it("writes TagDetail.outOfServiceUnmappedAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatTagDetailOutOfServiceUnmappedAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatTagDetailOutOfServiceUnmappedAt(null)).toBe("");
  });
});
