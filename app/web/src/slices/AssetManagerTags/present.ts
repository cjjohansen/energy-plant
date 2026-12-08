// Created by kairos-factory from strandvig.kairos.yml (slice AssetManagerTags). This file is yours: the factory creates
// it once and never overwrites it. The generated screen AssetManagerTagList calls these functions by name (ADR-0132
// section 4): change the bodies, keep the names and the signatures. The defaults keep the order the server sent, make
// no groups, write each date as it came and each datetime in the app's time zone (shared/time.ts).
// AssetManagerTags.view.test covers this file. No rule is decided here: the server decides.
import { formatDateTime } from "@/shared/time";
import type {
  MappedAssetStatusForAssetManagerRow,
  TagDetailForAssetManagerRow,
  TagMappingChangesRow,
  TagsForAssetManagerRow,
} from "./contract";

/** The order of the TagsForAssetManager rows on the screen. Default: the order the server sent (a view sets none). */
export function orderTagsForAssetManager(rows: readonly TagsForAssetManagerRow[]): TagsForAssetManagerRow[] {
  return [...rows];
}

/**
 * The groups of the TagsForAssetManager rows, each under the heading `key` (empty: no heading). The screen passes the
 * rows in the order of orderTagsForAssetManager. Default: one group with no heading, and none when there is no row.
 */
export function groupTagsForAssetManager(
  rows: readonly TagsForAssetManagerRow[],
): { key: string; rows: TagsForAssetManagerRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * The order of the MappedAssetStatusForAssetManager rows on the screen. Default: the order the server sent (a view sets
 * none).
 */
export function orderMappedAssetStatusForAssetManager(rows: readonly MappedAssetStatusForAssetManagerRow[]): MappedAssetStatusForAssetManagerRow[] {
  return [...rows];
}

/**
 * The groups of the MappedAssetStatusForAssetManager rows, each under the heading `key` (empty: no heading). The screen
 * passes the rows in the order of orderMappedAssetStatusForAssetManager. Default: one group with no heading, and none
 * when there is no row.
 */
export function groupMappedAssetStatusForAssetManager(
  rows: readonly MappedAssetStatusForAssetManagerRow[],
): { key: string; rows: MappedAssetStatusForAssetManagerRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * TagDetailForAssetManager.configuredAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the
 * day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatTagDetailForAssetManagerConfiguredAt(value: TagDetailForAssetManagerRow["configuredAt"]): string {
  return formatDateTime(value);
}

/**
 * TagDetailForAssetManager.mappedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day
 * and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatTagDetailForAssetManagerMappedAt(value: TagDetailForAssetManagerRow["mappedAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * TagDetailForAssetManager.unmappedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day
 * and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatTagDetailForAssetManagerUnmappedAt(value: TagDetailForAssetManagerRow["unmappedAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * TagDetailForAssetManager.outOfServiceUnmappedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it.
 * Default: the day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatTagDetailForAssetManagerOutOfServiceUnmappedAt(value: TagDetailForAssetManagerRow["outOfServiceUnmappedAt"]): string {
  return formatDateTime(value ?? "");
}

/** The order of the TagMappingChanges rows on the screen. Default: the order the server sent (a view sets none). */
export function orderTagMappingChanges(rows: readonly TagMappingChangesRow[]): TagMappingChangesRow[] {
  return [...rows];
}

/**
 * The groups of the TagMappingChanges rows, each under the heading `key` (empty: no heading). The screen passes the
 * rows in the order of orderTagMappingChanges. Default: one group with no heading, and none when there is no row.
 */
export function groupTagMappingChanges(
  rows: readonly TagMappingChangesRow[],
): { key: string; rows: TagMappingChangesRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * TagMappingChanges.changedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and the
 * time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatTagMappingChangesChangedAt(value: TagMappingChangesRow["changedAt"]): string {
  return formatDateTime(value);
}
