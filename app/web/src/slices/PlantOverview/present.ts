// Created by kairos-factory from strandvig.kairos.yml (slice PlantOverview). This file is yours: the factory creates it
// once and never overwrites it. The generated screen PlantMap calls these functions by name (ADR-0132 section 4):
// change the bodies, keep the names and the signatures. The defaults keep the order the server sent, make no groups,
// write each date as it came and each datetime in the app's time zone (shared/time.ts). PlantOverview.view.test covers
// this file. No rule is decided here: the server decides.
import { formatDateTime } from "@/shared/time";
import type { AssetTreeRow, PlantDetailRow, PlantsRow } from "./contract";

// The defaults of the views this file does not write itself (ADR-0153): the asset panel and the asset timeline
// (PlantAsset, PlantAssetEvents; emf-oxyph.4.2). A function written below with the same name wins.
export * from "./present.defaults";

/** The order of the Plants rows on the screen. Default: the order the server sent (a view sets none). */
export function orderPlants(rows: readonly PlantsRow[]): PlantsRow[] {
  return [...rows];
}

/**
 * The groups of the Plants rows, each under the heading `key` (empty: no heading). The screen passes the rows in the
 * order of orderPlants. Default: one group with no heading, and none when there is no row.
 */
export function groupPlants(rows: readonly PlantsRow[]): { key: string; rows: PlantsRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * PlantDetail.knownAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and the time in
 * the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatPlantDetailKnownAt(value: PlantDetailRow["knownAt"]): string {
  return formatDateTime(value);
}

/** The order of the AssetTree rows on the screen. Default: the order the server sent (a view sets none). */
export function orderAssetTree(rows: readonly AssetTreeRow[]): AssetTreeRow[] {
  return [...rows];
}

/**
 * The groups of the AssetTree rows, each under the heading `key` (empty: no heading). The screen passes the rows in the
 * order of orderAssetTree. Default: one group with no heading, and none when there is no row.
 */
export function groupAssetTree(rows: readonly AssetTreeRow[]): { key: string; rows: AssetTreeRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}
