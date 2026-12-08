// Created by kairos-factory from strandvig.kairos.yml (slice PlannerAssets). This file is yours: the factory creates it
// once and never overwrites it. The generated screen PlannerAssetList calls these functions by name (ADR-0132 section
// 4): change the bodies, keep the names and the signatures. The defaults keep the order the server sent, make no
// groups, write each date as it came and each datetime in the app's time zone (shared/time.ts). PlannerAssets.view.test
// covers this file. No rule is decided here: the server decides.
import type { AssetDetailForPlannerRow, AssetsForPlannerRow } from "./contract";

/** The order of the AssetsForPlanner rows on the screen. Default: the order the server sent (a view sets none). */
export function orderAssetsForPlanner(rows: readonly AssetsForPlannerRow[]): AssetsForPlannerRow[] {
  return [...rows];
}

/**
 * The groups of the AssetsForPlanner rows, each under the heading `key` (empty: no heading). The screen passes the rows
 * in the order of orderAssetsForPlanner. Default: one group with no heading, and none when there is no row.
 */
export function groupAssetsForPlanner(
  rows: readonly AssetsForPlannerRow[],
): { key: string; rows: AssetsForPlannerRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * AssetDetailForPlanner.registeredOn (date, ISO "2026-10-20") as the screen writes it. Default: the value as the server
 * sent it.
 */
export function formatAssetDetailForPlannerRegisteredOn(value: AssetDetailForPlannerRow["registeredOn"]): string {
  return value;
}

/**
 * AssetDetailForPlanner.decommissionedOn (date, ISO "2026-10-20") as the screen writes it. Default: the value as the
 * server sent it.
 */
export function formatAssetDetailForPlannerDecommissionedOn(value: AssetDetailForPlannerRow["decommissionedOn"]): string {
  return value ?? "";
}
