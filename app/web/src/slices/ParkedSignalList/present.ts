// Created by kairos-factory from strandvig.kairos.yml (slice ParkedSignalList). This file is yours: the factory creates
// it once and never overwrites it. The generated screen ParkedSignals calls these functions by name (ADR-0132 section
// 4): change the bodies, keep the names and the signatures. The defaults keep the order the server sent, make no
// groups, write each date as it came and each datetime in the app's time zone (shared/time.ts).
// ParkedSignalList.view.test covers this file. No rule is decided here: the server decides.
import { formatDateTime } from "@/shared/time";
import type { ParkedSignalsRow } from "./contract";

/** The order of the ParkedSignals rows on the screen. Default: the order the server sent (a view sets none). */
export function orderParkedSignals(rows: readonly ParkedSignalsRow[]): ParkedSignalsRow[] {
  return [...rows];
}

/**
 * The groups of the ParkedSignals rows, each under the heading `key` (empty: no heading). The screen passes the rows in
 * the order of orderParkedSignals. Default: one group with no heading, and none when there is no row.
 */
export function groupParkedSignals(rows: readonly ParkedSignalsRow[]): { key: string; rows: ParkedSignalsRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * ParkedSignals.observedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and the
 * time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatParkedSignalsObservedAt(value: ParkedSignalsRow["observedAt"]): string {
  return formatDateTime(value);
}

/**
 * ParkedSignals.parkedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and the time
 * in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatParkedSignalsParkedAt(value: ParkedSignalsRow["parkedAt"]): string {
  return formatDateTime(value);
}
