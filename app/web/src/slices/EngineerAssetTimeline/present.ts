// Created by kairos-factory from strandvig.kairos.yml (slice EngineerAssetTimeline). This file is yours: the factory
// creates it once and never overwrites it. The generated screen EngineerAssetTimelineList calls these functions by name
// (ADR-0132 section 4): change the bodies, keep the names and the signatures. The defaults keep the order the server
// sent, make no groups, write each date as it came and each datetime in the app's time zone (shared/time.ts).
// EngineerAssetTimeline.view.test covers this file. No rule is decided here: the server decides.
import { formatDateTime } from "@/shared/time";
import type { AssetSignalsForEngineerRow, AssetWorkRequestStepsForEngineerRow } from "./contract";

/**
 * The order of the AssetWorkRequestStepsForEngineer rows on the screen. Default: the order the server sent (a view sets
 * none).
 */
export function orderAssetWorkRequestStepsForEngineer(rows: readonly AssetWorkRequestStepsForEngineerRow[]): AssetWorkRequestStepsForEngineerRow[] {
  return [...rows];
}

/**
 * The groups of the AssetWorkRequestStepsForEngineer rows, each under the heading `key` (empty: no heading). The screen
 * passes the rows in the order of orderAssetWorkRequestStepsForEngineer. Default: one group with no heading, and none
 * when there is no row.
 */
export function groupAssetWorkRequestStepsForEngineer(
  rows: readonly AssetWorkRequestStepsForEngineerRow[],
): { key: string; rows: AssetWorkRequestStepsForEngineerRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * AssetWorkRequestStepsForEngineer.observedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default:
 * the day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsForEngineerObservedAt(value: AssetWorkRequestStepsForEngineerRow["observedAt"]): string {
  return formatDateTime(value);
}

/**
 * AssetWorkRequestStepsForEngineer.openedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default:
 * the day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsForEngineerOpenedAt(value: AssetWorkRequestStepsForEngineerRow["openedAt"]): string {
  return formatDateTime(value);
}

/**
 * AssetWorkRequestStepsForEngineer.workOrderCreatedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it.
 * Default: the day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsForEngineerWorkOrderCreatedAt(value: AssetWorkRequestStepsForEngineerRow["workOrderCreatedAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * AssetWorkRequestStepsForEngineer.sentAgainAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default:
 * the day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsForEngineerSentAgainAt(value: AssetWorkRequestStepsForEngineerRow["sentAgainAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * AssetWorkRequestStepsForEngineer.sentThirdTimeAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it.
 * Default: the day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsForEngineerSentThirdTimeAt(value: AssetWorkRequestStepsForEngineerRow["sentThirdTimeAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * AssetWorkRequestStepsForEngineer.failedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default:
 * the day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsForEngineerFailedAt(value: AssetWorkRequestStepsForEngineerRow["failedAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * AssetWorkRequestStepsForEngineer.declinedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default:
 * the day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsForEngineerDeclinedAt(value: AssetWorkRequestStepsForEngineerRow["declinedAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * AssetWorkRequestStepsForEngineer.retriedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default:
 * the day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsForEngineerRetriedAt(value: AssetWorkRequestStepsForEngineerRow["retriedAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * AssetWorkRequestStepsForEngineer.withdrawnAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default:
 * the day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsForEngineerWithdrawnAt(value: AssetWorkRequestStepsForEngineerRow["withdrawnAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * AssetWorkRequestStepsForEngineer.closedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default:
 * the day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsForEngineerClosedAt(value: AssetWorkRequestStepsForEngineerRow["closedAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * The order of the AssetSignalsForEngineer rows on the screen. Default: the order the server sent (a view sets none).
 */
export function orderAssetSignalsForEngineer(rows: readonly AssetSignalsForEngineerRow[]): AssetSignalsForEngineerRow[] {
  return [...rows];
}

/**
 * The groups of the AssetSignalsForEngineer rows, each under the heading `key` (empty: no heading). The screen passes
 * the rows in the order of orderAssetSignalsForEngineer. Default: one group with no heading, and none when there is no
 * row.
 */
export function groupAssetSignalsForEngineer(
  rows: readonly AssetSignalsForEngineerRow[],
): { key: string; rows: AssetSignalsForEngineerRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * AssetSignalsForEngineer.triagedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day
 * and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetSignalsForEngineerTriagedAt(value: AssetSignalsForEngineerRow["triagedAt"]): string {
  return formatDateTime(value);
}

/**
 * AssetSignalsForEngineer.observedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day
 * and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetSignalsForEngineerObservedAt(value: AssetSignalsForEngineerRow["observedAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * AssetSignalsForEngineer.returnedToNormalAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default:
 * the day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetSignalsForEngineerReturnedToNormalAt(value: AssetSignalsForEngineerRow["returnedToNormalAt"]): string {
  return formatDateTime(value ?? "");
}
