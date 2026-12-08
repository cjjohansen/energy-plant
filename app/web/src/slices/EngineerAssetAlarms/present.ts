// Created by kairos-factory from strandvig.kairos.yml (slice EngineerAssetAlarms). This file is yours: the factory
// creates it once and never overwrites it. The generated screen EngineerAssetAlarmMap calls these functions by name
// (ADR-0132 section 4): change the bodies, keep the names and the signatures. The defaults keep the order the server
// sent, make no groups, write each date as it came and each datetime in the app's time zone (shared/time.ts).
// EngineerAssetAlarms.view.test covers this file. No rule is decided here: the server decides.
import type { AssetAlarmStatusForEngineerRow } from "./contract";

/**
 * The order of the AssetAlarmStatusForEngineer rows on the screen. Default: the order the server sent (a view sets
 * none).
 */
export function orderAssetAlarmStatusForEngineer(rows: readonly AssetAlarmStatusForEngineerRow[]): AssetAlarmStatusForEngineerRow[] {
  return [...rows];
}

/**
 * The groups of the AssetAlarmStatusForEngineer rows, each under the heading `key` (empty: no heading). The screen
 * passes the rows in the order of orderAssetAlarmStatusForEngineer. Default: one group with no heading, and none when
 * there is no row.
 */
export function groupAssetAlarmStatusForEngineer(
  rows: readonly AssetAlarmStatusForEngineerRow[],
): { key: string; rows: AssetAlarmStatusForEngineerRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}
