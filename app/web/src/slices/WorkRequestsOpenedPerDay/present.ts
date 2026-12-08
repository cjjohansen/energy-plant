// Created by kairos-factory from strandvig.kairos.yml (slice WorkRequestsOpenedPerDay). This file is yours: the factory
// creates it once and never overwrites it. The generated screen OpenedPerDayChart calls these functions by name
// (ADR-0132 section 4): change the bodies, keep the names and the signatures. The defaults keep the order the server
// sent, make no groups, write each date as it came and each datetime in the app's time zone (shared/time.ts).
// WorkRequestsOpenedPerDay.view.test covers this file. No rule is decided here: the server decides.
import type { WorkRequestsPerDayRow } from "./contract";

/** The order of the WorkRequestsPerDay rows on the screen. Default: the order the server sent (a view sets none). */
export function orderWorkRequestsPerDay(rows: readonly WorkRequestsPerDayRow[]): WorkRequestsPerDayRow[] {
  return [...rows];
}

/**
 * The groups of the WorkRequestsPerDay rows, each under the heading `key` (empty: no heading). The screen passes the
 * rows in the order of orderWorkRequestsPerDay. Default: one group with no heading, and none when there is no row.
 */
export function groupWorkRequestsPerDay(
  rows: readonly WorkRequestsPerDayRow[],
): { key: string; rows: WorkRequestsPerDayRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * WorkRequestsPerDay.openedOn (date, ISO "2026-10-20") as the screen writes it. Default: the value as the server sent
 * it.
 */
export function formatWorkRequestsPerDayOpenedOn(value: WorkRequestsPerDayRow["openedOn"]): string {
  return value;
}
