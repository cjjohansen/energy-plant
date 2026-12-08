// Created by kairos-factory from strandvig.kairos.yml (slice OtTags). This file is yours: the factory creates it once
// and never overwrites it. The generated screen TagList calls these functions by name (ADR-0132 section 4): change the
// bodies, keep the names and the signatures. The defaults keep the order the server sent, make no groups, write each
// date as it came and each datetime in the app's time zone (shared/time.ts). OtTags.view.test covers this file. No rule
// is decided here: the server decides.
import { formatDateTime } from "@/shared/time";
import type { MappedAssetStatusRow, TagDetailRow, TagsRow } from "./contract";

/** The order of the Tags rows on the screen. Default: the order the server sent (a view sets none). */
export function orderTags(rows: readonly TagsRow[]): TagsRow[] {
  return [...rows];
}

/**
 * The groups of the Tags rows, each under the heading `key` (empty: no heading). The screen passes the rows in the
 * order of orderTags. Default: one group with no heading, and none when there is no row.
 */
export function groupTags(rows: readonly TagsRow[]): { key: string; rows: TagsRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/** The order of the MappedAssetStatus rows on the screen. Default: the order the server sent (a view sets none). */
export function orderMappedAssetStatus(rows: readonly MappedAssetStatusRow[]): MappedAssetStatusRow[] {
  return [...rows];
}

/**
 * The groups of the MappedAssetStatus rows, each under the heading `key` (empty: no heading). The screen passes the
 * rows in the order of orderMappedAssetStatus. Default: one group with no heading, and none when there is no row.
 */
export function groupMappedAssetStatus(
  rows: readonly MappedAssetStatusRow[],
): { key: string; rows: MappedAssetStatusRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * TagDetail.configuredAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and the time
 * in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatTagDetailConfiguredAt(value: TagDetailRow["configuredAt"]): string {
  return formatDateTime(value);
}

/**
 * TagDetail.mappedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and the time in
 * the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatTagDetailMappedAt(value: TagDetailRow["mappedAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * TagDetail.unmappedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and the time in
 * the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatTagDetailUnmappedAt(value: TagDetailRow["unmappedAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * TagDetail.outOfServiceUnmappedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and
 * the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatTagDetailOutOfServiceUnmappedAt(value: TagDetailRow["outOfServiceUnmappedAt"]): string {
  return formatDateTime(value ?? "");
}
