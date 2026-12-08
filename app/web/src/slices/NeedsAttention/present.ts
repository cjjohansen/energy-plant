// Created by kairos-factory from strandvig.kairos.yml (slice NeedsAttention). This file is yours: the factory creates
// it once and never overwrites it. The generated screen NeedsAttention calls these functions by name (ADR-0132 section
// 4): change the bodies, keep the names and the signatures. The defaults keep the order the server sent, make no
// groups, write each date as it came and each datetime in the app's time zone (shared/time.ts).
// NeedsAttention.view.test covers this file. No rule is decided here: the server decides.
import { formatDateTime } from "@/shared/time";
import type { FailedWorkRequestsRow, ParkedSignalsForPlannerRow } from "./contract";

/** The order of the FailedWorkRequests rows on the screen. Default: the order the server sent (a view sets none). */
export function orderFailedWorkRequests(rows: readonly FailedWorkRequestsRow[]): FailedWorkRequestsRow[] {
  return [...rows];
}

/**
 * The groups of the FailedWorkRequests rows, each under the heading `key` (empty: no heading). The screen passes the
 * rows in the order of orderFailedWorkRequests. Default: one group with no heading, and none when there is no row.
 */
export function groupFailedWorkRequests(
  rows: readonly FailedWorkRequestsRow[],
): { key: string; rows: FailedWorkRequestsRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * FailedWorkRequests.since (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and the
 * time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatFailedWorkRequestsSince(value: FailedWorkRequestsRow["since"]): string {
  return formatDateTime(value);
}

/**
 * The order of the ParkedSignalsForPlanner rows on the screen. Default: the order the server sent (a view sets none).
 */
export function orderParkedSignalsForPlanner(rows: readonly ParkedSignalsForPlannerRow[]): ParkedSignalsForPlannerRow[] {
  return [...rows];
}

/**
 * The groups of the ParkedSignalsForPlanner rows, each under the heading `key` (empty: no heading). The screen passes
 * the rows in the order of orderParkedSignalsForPlanner. Default: one group with no heading, and none when there is no
 * row.
 */
export function groupParkedSignalsForPlanner(
  rows: readonly ParkedSignalsForPlannerRow[],
): { key: string; rows: ParkedSignalsForPlannerRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * ParkedSignalsForPlanner.observedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day
 * and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatParkedSignalsForPlannerObservedAt(value: ParkedSignalsForPlannerRow["observedAt"]): string {
  return formatDateTime(value);
}

/**
 * ParkedSignalsForPlanner.parkedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and
 * the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatParkedSignalsForPlannerParkedAt(value: ParkedSignalsForPlannerRow["parkedAt"]): string {
  return formatDateTime(value);
}
