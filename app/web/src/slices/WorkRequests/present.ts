// Created by kairos-factory from strandvig.kairos.yml (slice WorkRequests). This file is yours: the factory creates it
// once and never overwrites it. The generated screen WorkRequestList calls these functions by name (ADR-0132 section
// 4): change the bodies, keep the names and the signatures. The defaults keep the order the server sent, make no
// groups, write each date as it came and each datetime in the app's time zone (shared/time.ts). WorkRequests.view.test
// covers this file. No rule is decided here: the server decides.
import { formatDateTime } from "@/shared/time";
import type { WorkRequestDetailRow, WorkRequestRowsRow } from "./contract";

/** The order of the WorkRequestRows rows on the screen. Default: the order the server sent (a view sets none). */
export function orderWorkRequestRows(rows: readonly WorkRequestRowsRow[]): WorkRequestRowsRow[] {
  return [...rows];
}

/**
 * The groups of the WorkRequestRows rows, each under the heading `key` (empty: no heading). The screen passes the rows
 * in the order of orderWorkRequestRows. Default: one group with no heading, and none when there is no row.
 */
export function groupWorkRequestRows(
  rows: readonly WorkRequestRowsRow[],
): { key: string; rows: WorkRequestRowsRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * WorkRequestRows.openedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and the
 * time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatWorkRequestRowsOpenedAt(value: WorkRequestRowsRow["openedAt"]): string {
  return formatDateTime(value);
}

/**
 * WorkRequestRows.returnedToNormalAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day
 * and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatWorkRequestRowsReturnedToNormalAt(value: WorkRequestRowsRow["returnedToNormalAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * WorkRequestDetail.observedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and the
 * time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatWorkRequestDetailObservedAt(value: WorkRequestDetailRow["observedAt"]): string {
  return formatDateTime(value);
}

/**
 * WorkRequestDetail.openedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and the
 * time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatWorkRequestDetailOpenedAt(value: WorkRequestDetailRow["openedAt"]): string {
  return formatDateTime(value);
}

/**
 * WorkRequestDetail.erpClosedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and
 * the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatWorkRequestDetailErpClosedAt(value: WorkRequestDetailRow["erpClosedAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * WorkRequestDetail.returnedToNormalAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day
 * and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatWorkRequestDetailReturnedToNormalAt(value: WorkRequestDetailRow["returnedToNormalAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * WorkRequestDetail.lastJoinedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and
 * the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatWorkRequestDetailLastJoinedAt(value: WorkRequestDetailRow["lastJoinedAt"]): string {
  return formatDateTime(value ?? "");
}
