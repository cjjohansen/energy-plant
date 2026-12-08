// Created by kairos-factory from strandvig.kairos.yml (slice ItAssets). This file is yours: the factory creates it once
// and never overwrites it. The generated screen AssetList calls these functions by name (ADR-0132 section 4): change
// the bodies, keep the names and the signatures. The defaults keep the order the server sent, make no groups, write
// each date as it came and each datetime in the app's time zone (shared/time.ts). ItAssets.view.test covers this file.
// No rule is decided here: the server decides.
import type { AssetDetailRow, AssetsRow } from "./contract";

/** The order of the Assets rows on the screen. Default: the order the server sent (a view sets none). */
export function orderAssets(rows: readonly AssetsRow[]): AssetsRow[] {
  return [...rows];
}

/**
 * The groups of the Assets rows, each under the heading `key` (empty: no heading). The screen passes the rows in the
 * order of orderAssets. Default: one group with no heading, and none when there is no row.
 */
export function groupAssets(rows: readonly AssetsRow[]): { key: string; rows: AssetsRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * AssetDetail.registeredOn (date, ISO "2026-10-20") as the screen writes it. Default: the value as the server sent it.
 */
export function formatAssetDetailRegisteredOn(value: AssetDetailRow["registeredOn"]): string {
  return value;
}

/**
 * AssetDetail.decommissionedOn (date, ISO "2026-10-20") as the screen writes it. Default: the value as the server sent
 * it.
 */
export function formatAssetDetailDecommissionedOn(value: AssetDetailRow["decommissionedOn"]): string {
  return value ?? "";
}
