// Created by kairos-factory from strandvig.kairos.yml (slice EngineerNeedsAttention). This file is yours: the factory
// creates it once and never overwrites it. The generated screen EngineerNeedsAttention calls these functions by name
// (ADR-0132 section 4): change the bodies, keep the names and the signatures. The defaults keep the order the server
// sent, make no groups, write each date as it came and each datetime in the app's time zone (shared/time.ts).
// EngineerNeedsAttention.view.test covers this file. No rule is decided here: the server decides.
import { formatDateTime } from "@/shared/time";
import type { FailedWorkRequestsForEngineerRow } from "./contract";

/**
 * The order of the FailedWorkRequestsForEngineer rows on the screen. Default: the order the server sent (a view sets
 * none).
 */
export function orderFailedWorkRequestsForEngineer(rows: readonly FailedWorkRequestsForEngineerRow[]): FailedWorkRequestsForEngineerRow[] {
  return [...rows];
}

/**
 * The groups of the FailedWorkRequestsForEngineer rows, each under the heading `key` (empty: no heading). The screen
 * passes the rows in the order of orderFailedWorkRequestsForEngineer. Default: one group with no heading, and none when
 * there is no row.
 */
export function groupFailedWorkRequestsForEngineer(
  rows: readonly FailedWorkRequestsForEngineerRow[],
): { key: string; rows: FailedWorkRequestsForEngineerRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * FailedWorkRequestsForEngineer.since (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day
 * and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatFailedWorkRequestsForEngineerSince(value: FailedWorkRequestsForEngineerRow["since"]): string {
  return formatDateTime(value);
}
