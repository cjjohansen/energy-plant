// Created by kairos-factory from strandvig.kairos.yml (slice TagTrends). This file is yours: the factory creates it
// once and never overwrites it. The generated screen TagTrendList calls these functions by name (ADR-0132 section 4):
// change the bodies, keep the names and the signatures. The defaults keep the order the server sent, make no groups,
// write each date as it came and each datetime in the app's time zone (shared/time.ts). TagTrends.view.test covers this
// file. No rule is decided here: the server decides.
import { formatDateTime } from "@/shared/time";
import type { TagSeriesDetailRow, TagSeriesRow, TagValuesRow } from "./contract";

/** The order of the TagSeries rows on the screen. Default: the order the server sent (a view sets none). */
export function orderTagSeries(rows: readonly TagSeriesRow[]): TagSeriesRow[] {
  return [...rows];
}

/**
 * The groups of the TagSeries rows, each under the heading `key` (empty: no heading). The screen passes the rows in the
 * order of orderTagSeries. Default: one group with no heading, and none when there is no row.
 */
export function groupTagSeries(rows: readonly TagSeriesRow[]): { key: string; rows: TagSeriesRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * TagSeries.latestSampledAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and the
 * time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatTagSeriesLatestSampledAt(value: TagSeriesRow["latestSampledAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * TagSeriesDetail.configuredAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and the
 * time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatTagSeriesDetailConfiguredAt(value: TagSeriesDetailRow["configuredAt"]): string {
  return formatDateTime(value);
}

/**
 * TagSeriesDetail.latestSampledAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and
 * the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatTagSeriesDetailLatestSampledAt(value: TagSeriesDetailRow["latestSampledAt"]): string {
  return formatDateTime(value ?? "");
}

/** The order of the TagValues rows on the screen. Default: the order the server sent (a view sets none). */
export function orderTagValues(rows: readonly TagValuesRow[]): TagValuesRow[] {
  return [...rows];
}

/**
 * The groups of the TagValues rows, each under the heading `key` (empty: no heading). The screen passes the rows in the
 * order of orderTagValues. Default: one group with no heading, and none when there is no row.
 */
export function groupTagValues(rows: readonly TagValuesRow[]): { key: string; rows: TagValuesRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * TagValues.sampledAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and the time in
 * the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatTagValuesSampledAt(value: TagValuesRow["sampledAt"]): string {
  return formatDateTime(value);
}
