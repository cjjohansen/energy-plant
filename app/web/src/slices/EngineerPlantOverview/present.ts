// Created by kairos-factory from strandvig.kairos.yml (slice EngineerPlantOverview). This file is yours: the factory
// creates it once and never overwrites it. The generated screen EngineerPlantMap calls these functions by name
// (ADR-0132 section 4): change the bodies, keep the names and the signatures. The defaults keep the order the server
// sent, make no groups, write each date as it came and each datetime in the app's time zone (shared/time.ts).
// EngineerPlantOverview.view.test covers this file. No rule is decided here: the server decides.
import type { PlantsForEngineerRow } from "./contract";

/** The order of the PlantsForEngineer rows on the screen. Default: the order the server sent (a view sets none). */
export function orderPlantsForEngineer(rows: readonly PlantsForEngineerRow[]): PlantsForEngineerRow[] {
  return [...rows];
}

/**
 * The groups of the PlantsForEngineer rows, each under the heading `key` (empty: no heading). The screen passes the
 * rows in the order of orderPlantsForEngineer. Default: one group with no heading, and none when there is no row.
 */
export function groupPlantsForEngineer(
  rows: readonly PlantsForEngineerRow[],
): { key: string; rows: PlantsForEngineerRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}
