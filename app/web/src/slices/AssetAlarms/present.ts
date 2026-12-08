// Created by kairos-factory from strandvig.kairos.yml (slice AssetAlarms). This file is yours: the factory creates it
// once and never overwrites it. The generated screen AssetAlarmMap calls these functions by name (ADR-0132 section 4):
// change the bodies, keep the names and the signatures. The defaults keep the order the server sent, make no groups,
// write each date as it came and each datetime in the app's time zone (shared/time.ts). AssetAlarms.view.test covers
// this file. No rule is decided here: the server decides.
import type { AssetAlarmStatusRow, PlantOpenPriorityRow } from "./contract";

/** The order of the AssetAlarmStatus rows on the screen. Default: the order the server sent (a view sets none). */
export function orderAssetAlarmStatus(rows: readonly AssetAlarmStatusRow[]): AssetAlarmStatusRow[] {
  return [...rows];
}

/**
 * The groups of the AssetAlarmStatus rows, each under the heading `key` (empty: no heading). The screen passes the rows
 * in the order of orderAssetAlarmStatus. Default: one group with no heading, and none when there is no row.
 */
export function groupAssetAlarmStatus(
  rows: readonly AssetAlarmStatusRow[],
): { key: string; rows: AssetAlarmStatusRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/** The order of the PlantOpenPriority rows on the screen. Default: the order the server sent (a view sets none). */
export function orderPlantOpenPriority(rows: readonly PlantOpenPriorityRow[]): PlantOpenPriorityRow[] {
  return [...rows];
}

/**
 * The groups of the PlantOpenPriority rows, each under the heading `key` (empty: no heading). The screen passes the
 * rows in the order of orderPlantOpenPriority. Default: one group with no heading, and none when there is no row.
 */
export function groupPlantOpenPriority(
  rows: readonly PlantOpenPriorityRow[],
): { key: string; rows: PlantOpenPriorityRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}
