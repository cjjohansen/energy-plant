// Created by kairos-factory from strandvig.kairos.yml (slice AssetManagerAssets). This file is yours: the factory
// creates it once and never overwrites it. The generated screen AssetManagerAssetList calls these functions by name
// (ADR-0132 section 4): change the bodies, keep the names and the signatures. The defaults keep the order the server
// sent, make no groups, write each date as it came and each datetime in the app's time zone (shared/time.ts).
// AssetManagerAssets.view.test covers this file. No rule is decided here: the server decides.
import type { AssetDetailForAssetManagerRow, AssetsForAssetManagerRow } from "./contract";

/** The order of the AssetsForAssetManager rows on the screen. Default: the order the server sent (a view sets none). */
export function orderAssetsForAssetManager(rows: readonly AssetsForAssetManagerRow[]): AssetsForAssetManagerRow[] {
  return [...rows];
}

/**
 * The groups of the AssetsForAssetManager rows, each under the heading `key` (empty: no heading). The screen passes the
 * rows in the order of orderAssetsForAssetManager. Default: one group with no heading, and none when there is no row.
 */
export function groupAssetsForAssetManager(
  rows: readonly AssetsForAssetManagerRow[],
): { key: string; rows: AssetsForAssetManagerRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * AssetDetailForAssetManager.registeredOn (date, ISO "2026-10-20") as the screen writes it. Default: the value as the
 * server sent it.
 */
export function formatAssetDetailForAssetManagerRegisteredOn(value: AssetDetailForAssetManagerRow["registeredOn"]): string {
  return value;
}

/**
 * AssetDetailForAssetManager.decommissionedOn (date, ISO "2026-10-20") as the screen writes it. Default: the value as
 * the server sent it.
 */
export function formatAssetDetailForAssetManagerDecommissionedOn(value: AssetDetailForAssetManagerRow["decommissionedOn"]): string {
  return value ?? "";
}
