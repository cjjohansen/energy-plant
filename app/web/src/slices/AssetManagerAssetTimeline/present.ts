// Created by kairos-factory from strandvig.kairos.yml (slice AssetManagerAssetTimeline). This file is yours: the
// factory creates it once and never overwrites it. The generated screen AssetManagerAssetTimelineList calls these
// functions by name (ADR-0132 section 4): change the bodies, keep the names and the signatures. The defaults keep the
// order the server sent, make no groups, write each date as it came and each datetime in the app's time zone
// (shared/time.ts). AssetManagerAssetTimeline.view.test covers this file. No rule is decided here: the server decides.
import { formatDateTime } from "@/shared/time";
import type { AssetSignalsForAssetManagerRow, AssetWorkRequestStepsForAssetManagerRow } from "./contract";

/**
 * The order of the AssetWorkRequestStepsForAssetManager rows on the screen. Default: the order the server sent (a view
 * sets none).
 */
export function orderAssetWorkRequestStepsForAssetManager(rows: readonly AssetWorkRequestStepsForAssetManagerRow[]): AssetWorkRequestStepsForAssetManagerRow[] {
  return [...rows];
}

/**
 * The groups of the AssetWorkRequestStepsForAssetManager rows, each under the heading `key` (empty: no heading). The
 * screen passes the rows in the order of orderAssetWorkRequestStepsForAssetManager. Default: one group with no heading,
 * and none when there is no row.
 */
export function groupAssetWorkRequestStepsForAssetManager(
  rows: readonly AssetWorkRequestStepsForAssetManagerRow[],
): { key: string; rows: AssetWorkRequestStepsForAssetManagerRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * AssetWorkRequestStepsForAssetManager.observedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it.
 * Default: the day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsForAssetManagerObservedAt(value: AssetWorkRequestStepsForAssetManagerRow["observedAt"]): string {
  return formatDateTime(value);
}

/**
 * AssetWorkRequestStepsForAssetManager.openedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it.
 * Default: the day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsForAssetManagerOpenedAt(value: AssetWorkRequestStepsForAssetManagerRow["openedAt"]): string {
  return formatDateTime(value);
}

/**
 * AssetWorkRequestStepsForAssetManager.workOrderCreatedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes
 * it. Default: the day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsForAssetManagerWorkOrderCreatedAt(value: AssetWorkRequestStepsForAssetManagerRow["workOrderCreatedAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * AssetWorkRequestStepsForAssetManager.sentAgainAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it.
 * Default: the day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsForAssetManagerSentAgainAt(value: AssetWorkRequestStepsForAssetManagerRow["sentAgainAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * AssetWorkRequestStepsForAssetManager.sentThirdTimeAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it.
 * Default: the day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsForAssetManagerSentThirdTimeAt(value: AssetWorkRequestStepsForAssetManagerRow["sentThirdTimeAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * AssetWorkRequestStepsForAssetManager.failedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it.
 * Default: the day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsForAssetManagerFailedAt(value: AssetWorkRequestStepsForAssetManagerRow["failedAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * AssetWorkRequestStepsForAssetManager.declinedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it.
 * Default: the day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsForAssetManagerDeclinedAt(value: AssetWorkRequestStepsForAssetManagerRow["declinedAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * AssetWorkRequestStepsForAssetManager.retriedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it.
 * Default: the day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsForAssetManagerRetriedAt(value: AssetWorkRequestStepsForAssetManagerRow["retriedAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * AssetWorkRequestStepsForAssetManager.withdrawnAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it.
 * Default: the day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsForAssetManagerWithdrawnAt(value: AssetWorkRequestStepsForAssetManagerRow["withdrawnAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * AssetWorkRequestStepsForAssetManager.closedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it.
 * Default: the day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsForAssetManagerClosedAt(value: AssetWorkRequestStepsForAssetManagerRow["closedAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * The order of the AssetSignalsForAssetManager rows on the screen. Default: the order the server sent (a view sets
 * none).
 */
export function orderAssetSignalsForAssetManager(rows: readonly AssetSignalsForAssetManagerRow[]): AssetSignalsForAssetManagerRow[] {
  return [...rows];
}

/**
 * The groups of the AssetSignalsForAssetManager rows, each under the heading `key` (empty: no heading). The screen
 * passes the rows in the order of orderAssetSignalsForAssetManager. Default: one group with no heading, and none when
 * there is no row.
 */
export function groupAssetSignalsForAssetManager(
  rows: readonly AssetSignalsForAssetManagerRow[],
): { key: string; rows: AssetSignalsForAssetManagerRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * AssetSignalsForAssetManager.triagedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the
 * day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetSignalsForAssetManagerTriagedAt(value: AssetSignalsForAssetManagerRow["triagedAt"]): string {
  return formatDateTime(value);
}

/**
 * AssetSignalsForAssetManager.observedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the
 * day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetSignalsForAssetManagerObservedAt(value: AssetSignalsForAssetManagerRow["observedAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * AssetSignalsForAssetManager.returnedToNormalAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it.
 * Default: the day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetSignalsForAssetManagerReturnedToNormalAt(value: AssetSignalsForAssetManagerRow["returnedToNormalAt"]): string {
  return formatDateTime(value ?? "");
}
