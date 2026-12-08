// Created by kairos-factory from strandvig.kairos.yml (slice MaintenanceSignals). This file is yours: the factory
// creates it once and never overwrites it. The generated screen SignalList calls these functions by name (ADR-0132
// section 4): change the bodies, keep the names and the signatures. The defaults keep the order the server sent, make
// no groups, write each date as it came and each datetime in the app's time zone (shared/time.ts).
// MaintenanceSignals.view.test covers this file. No rule is decided here: the server decides.
import { formatDateTime } from "@/shared/time";
import type { SignalDetailRow, SignalsRow } from "./contract";

/** The order of the Signals rows on the screen. Default: the order the server sent (a view sets none). */
export function orderSignals(rows: readonly SignalsRow[]): SignalsRow[] {
  return [...rows];
}

/**
 * The groups of the Signals rows, each under the heading `key` (empty: no heading). The screen passes the rows in the
 * order of orderSignals. Default: one group with no heading, and none when there is no row.
 */
export function groupSignals(rows: readonly SignalsRow[]): { key: string; rows: SignalsRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * Signals.observedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and the time in
 * the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatSignalsObservedAt(value: SignalsRow["observedAt"]): string {
  return formatDateTime(value);
}

/**
 * SignalDetail.observedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and the time
 * in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatSignalDetailObservedAt(value: SignalDetailRow["observedAt"]): string {
  return formatDateTime(value);
}

/**
 * SignalDetail.receivedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and the time
 * in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatSignalDetailReceivedAt(value: SignalDetailRow["receivedAt"]): string {
  return formatDateTime(value);
}

/**
 * SignalDetail.returnedToNormalAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and
 * the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatSignalDetailReturnedToNormalAt(value: SignalDetailRow["returnedToNormalAt"]): string {
  return formatDateTime(value ?? "");
}
