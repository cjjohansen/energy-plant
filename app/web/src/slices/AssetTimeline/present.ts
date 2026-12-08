// Created by kairos-factory from strandvig.kairos.yml (slice AssetTimeline). This file is yours: the factory creates it
// once and never overwrites it. The generated screen AssetTimelineList calls these functions by name (ADR-0132 section
// 4): change the bodies, keep the names and the signatures. The defaults keep the order the server sent, make no
// groups, write each date as it came and each datetime in the app's time zone (shared/time.ts). AssetTimeline.view.test
// covers this file. No rule is decided here: the server decides.
import { formatDateTime } from "@/shared/time";
import type { AssetSignalsRow, AssetWorkRequestStepsRow } from "./contract";

/** The order of the AssetWorkRequestSteps rows on the screen. Default: the order the server sent (a view sets none). */
export function orderAssetWorkRequestSteps(rows: readonly AssetWorkRequestStepsRow[]): AssetWorkRequestStepsRow[] {
  return [...rows];
}

/**
 * The groups of the AssetWorkRequestSteps rows, each under the heading `key` (empty: no heading). The screen passes the
 * rows in the order of orderAssetWorkRequestSteps. Default: one group with no heading, and none when there is no row.
 */
export function groupAssetWorkRequestSteps(
  rows: readonly AssetWorkRequestStepsRow[],
): { key: string; rows: AssetWorkRequestStepsRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * AssetWorkRequestSteps.observedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and
 * the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsObservedAt(value: AssetWorkRequestStepsRow["observedAt"]): string {
  return formatDateTime(value);
}

/**
 * AssetWorkRequestSteps.openedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and
 * the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsOpenedAt(value: AssetWorkRequestStepsRow["openedAt"]): string {
  return formatDateTime(value);
}

/**
 * AssetWorkRequestSteps.workOrderCreatedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the
 * day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsWorkOrderCreatedAt(value: AssetWorkRequestStepsRow["workOrderCreatedAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * AssetWorkRequestSteps.sentAgainAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day
 * and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsSentAgainAt(value: AssetWorkRequestStepsRow["sentAgainAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * AssetWorkRequestSteps.sentThirdTimeAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the
 * day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsSentThirdTimeAt(value: AssetWorkRequestStepsRow["sentThirdTimeAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * AssetWorkRequestSteps.failedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and
 * the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsFailedAt(value: AssetWorkRequestStepsRow["failedAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * AssetWorkRequestSteps.declinedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and
 * the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsDeclinedAt(value: AssetWorkRequestStepsRow["declinedAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * AssetWorkRequestSteps.retriedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and
 * the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsRetriedAt(value: AssetWorkRequestStepsRow["retriedAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * AssetWorkRequestSteps.withdrawnAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day
 * and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsWithdrawnAt(value: AssetWorkRequestStepsRow["withdrawnAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * AssetWorkRequestSteps.closedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and
 * the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetWorkRequestStepsClosedAt(value: AssetWorkRequestStepsRow["closedAt"]): string {
  return formatDateTime(value ?? "");
}

/** The order of the AssetSignals rows on the screen. Default: the order the server sent (a view sets none). */
export function orderAssetSignals(rows: readonly AssetSignalsRow[]): AssetSignalsRow[] {
  return [...rows];
}

/**
 * The groups of the AssetSignals rows, each under the heading `key` (empty: no heading). The screen passes the rows in
 * the order of orderAssetSignals. Default: one group with no heading, and none when there is no row.
 */
export function groupAssetSignals(rows: readonly AssetSignalsRow[]): { key: string; rows: AssetSignalsRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * AssetSignals.triagedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and the time
 * in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetSignalsTriagedAt(value: AssetSignalsRow["triagedAt"]): string {
  return formatDateTime(value);
}

/**
 * AssetSignals.observedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and the time
 * in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetSignalsObservedAt(value: AssetSignalsRow["observedAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * AssetSignals.returnedToNormalAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and
 * the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatAssetSignalsReturnedToNormalAt(value: AssetSignalsRow["returnedToNormalAt"]): string {
  return formatDateTime(value ?? "");
}
