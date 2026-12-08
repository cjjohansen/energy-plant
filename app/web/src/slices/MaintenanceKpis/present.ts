// Created by kairos-factory from strandvig.kairos.yml (slice MaintenanceKpis). This file is yours: the factory creates
// it once and never overwrites it. The generated screen KpiPanel calls these functions by name (ADR-0132 section 4):
// change the bodies, keep the names and the signatures. The defaults keep the order the server sent, make no groups,
// write each date as it came and each datetime in the app's time zone (shared/time.ts). MaintenanceKpis.view.test
// covers this file. No rule is decided here: the server decides.
import { formatDateTime } from "@/shared/time";
import type { OpenWorkPerAreaRow, WorkRequestKpiRowsRow } from "./contract";

/** The order of the WorkRequestKpiRows rows on the screen. Default: the order the server sent (a view sets none). */
export function orderWorkRequestKpiRows(rows: readonly WorkRequestKpiRowsRow[]): WorkRequestKpiRowsRow[] {
  return [...rows];
}

/**
 * The groups of the WorkRequestKpiRows rows, each under the heading `key` (empty: no heading). The screen passes the
 * rows in the order of orderWorkRequestKpiRows. Default: one group with no heading, and none when there is no row.
 */
export function groupWorkRequestKpiRows(
  rows: readonly WorkRequestKpiRowsRow[],
): { key: string; rows: WorkRequestKpiRowsRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/** The order of the OpenWorkPerArea rows on the screen. Default: the order the server sent (a view sets none). */
export function orderOpenWorkPerArea(rows: readonly OpenWorkPerAreaRow[]): OpenWorkPerAreaRow[] {
  return [...rows];
}

/**
 * The groups of the OpenWorkPerArea rows, each under the heading `key` (empty: no heading). The screen passes the rows
 * in the order of orderOpenWorkPerArea. Default: one group with no heading, and none when there is no row.
 */
export function groupOpenWorkPerArea(
  rows: readonly OpenWorkPerAreaRow[],
): { key: string; rows: OpenWorkPerAreaRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * WorkRequestKpiRows.observedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and
 * the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatWorkRequestKpiRowsObservedAt(value: WorkRequestKpiRowsRow["observedAt"]): string {
  return formatDateTime(value);
}

/**
 * WorkRequestKpiRows.openedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and the
 * time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatWorkRequestKpiRowsOpenedAt(value: WorkRequestKpiRowsRow["openedAt"]): string {
  return formatDateTime(value);
}

/**
 * WorkRequestKpiRows.workOrderCreatedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the
 * day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatWorkRequestKpiRowsWorkOrderCreatedAt(value: WorkRequestKpiRowsRow["workOrderCreatedAt"]): string {
  return formatDateTime(value ?? "");
}

/**
 * WorkRequestKpiRows.closedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and the
 * time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatWorkRequestKpiRowsClosedAt(value: WorkRequestKpiRowsRow["closedAt"]): string {
  return formatDateTime(value ?? "");
}
