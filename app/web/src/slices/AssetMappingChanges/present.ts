// Created by kairos-factory from strandvig.kairos.yml (slice AssetMappingChanges). This file is yours: the factory
// creates it once and never overwrites it. The generated screen AssetMappingChangeList calls these functions by name
// (ADR-0132 section 4): change the bodies, keep the names and the signatures. The defaults keep the order the server
// sent, make no groups, write each date as it came and each datetime in the app's time zone (shared/time.ts).
// AssetMappingChanges.view.test covers this file. No rule is decided here: the server decides.
import { formatDateTime } from "@/shared/time";
import type { MappingChangesOfAssetsRow } from "./contract";

/**
 * The order of the MappingChangesOfAssets rows on the screen. Default: the order the server sent (a view sets none).
 */
export function orderMappingChangesOfAssets(rows: readonly MappingChangesOfAssetsRow[]): MappingChangesOfAssetsRow[] {
  return [...rows];
}

/**
 * The groups of the MappingChangesOfAssets rows, each under the heading `key` (empty: no heading). The screen passes
 * the rows in the order of orderMappingChangesOfAssets. Default: one group with no heading, and none when there is no
 * row.
 */
export function groupMappingChangesOfAssets(
  rows: readonly MappingChangesOfAssetsRow[],
): { key: string; rows: MappingChangesOfAssetsRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * MappingChangesOfAssets.changedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and
 * the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatMappingChangesOfAssetsChangedAt(value: MappingChangesOfAssetsRow["changedAt"]): string {
  return formatDateTime(value);
}
