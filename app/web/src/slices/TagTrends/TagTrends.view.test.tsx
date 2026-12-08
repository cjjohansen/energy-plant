// Created by kairos-factory from strandvig.kairos.yml (slice TagTrends). This file is yours: the factory creates it
// once and never overwrites it. The tests of present.ts: they pin its default bodies. Change them when you change
// present.ts.
import { describe, expect, it } from "vitest";
import type { TagSeriesRow, TagValuesRow } from "./contract";
import {
  formatTagSeriesDetailConfiguredAt,
  formatTagSeriesDetailLatestSampledAt,
  formatTagSeriesLatestSampledAt,
  formatTagValuesSampledAt,
  groupTagSeries,
  groupTagValues,
  orderTagSeries,
  orderTagValues,
} from "./present";

// Stand-in rows: the default bodies read no field. Give them the fields present.ts reads.
const tagSeriesRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as TagSeriesRow[];
const tagValuesRows = [{ n: 1 }, { n: 2 }, { n: 3 }] as unknown as TagValuesRow[];

describe("TagTrends presentation", () => {
  it("keeps the order the server sent the TagSeries rows in", () => {
    expect(orderTagSeries(tagSeriesRows)).toEqual(tagSeriesRows);
  });

  it("puts the TagSeries rows in one group with no heading", () => {
    expect(groupTagSeries(tagSeriesRows)).toEqual([{ key: "", rows: tagSeriesRows }]);
    expect(groupTagSeries([])).toEqual([]);
  });

  it("writes TagSeries.latestSampledAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatTagSeriesLatestSampledAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatTagSeriesLatestSampledAt(null)).toBe("");
  });

  it("writes TagSeriesDetail.configuredAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatTagSeriesDetailConfiguredAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });

  it("writes TagSeriesDetail.latestSampledAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatTagSeriesDetailLatestSampledAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
    expect(formatTagSeriesDetailLatestSampledAt(null)).toBe("");
  });

  it("keeps the order the server sent the TagValues rows in", () => {
    expect(orderTagValues(tagValuesRows)).toEqual(tagValuesRows);
  });

  it("puts the TagValues rows in one group with no heading", () => {
    expect(groupTagValues(tagValuesRows)).toEqual([{ key: "", rows: tagValuesRows }]);
    expect(groupTagValues([])).toEqual([]);
  });

  it("writes TagValues.sampledAt in the app's time zone (Europe/Copenhagen by default)", () => {
    expect(formatTagValuesSampledAt("2026-10-20T09:00:00Z")).toBe("Tue 20 Oct · 11:00");
  });
});
