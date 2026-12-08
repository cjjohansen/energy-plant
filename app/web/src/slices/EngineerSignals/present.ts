// Created by kairos-factory from strandvig.kairos.yml (slice EngineerSignals). This file is yours: the factory creates
// it once and never overwrites it. The generated screen EngineerSignalList calls these functions by name (ADR-0132
// section 4): change the bodies, keep the names and the signatures. The defaults keep the order the server sent, make
// no groups, write each date as it came and each datetime in the app's time zone (shared/time.ts).
// EngineerSignals.view.test covers this file. No rule is decided here: the server decides.
import { formatDateTime } from "@/shared/time";
import type { SignalDetailForEngineerRow, SignalsForEngineerRow } from "./contract";

/** The order of the SignalsForEngineer rows on the screen. Default: the order the server sent (a view sets none). */
export function orderSignalsForEngineer(rows: readonly SignalsForEngineerRow[]): SignalsForEngineerRow[] {
  return [...rows];
}

/**
 * The groups of the SignalsForEngineer rows, each under the heading `key` (empty: no heading). The screen passes the
 * rows in the order of orderSignalsForEngineer. Default: one group with no heading, and none when there is no row.
 */
export function groupSignalsForEngineer(
  rows: readonly SignalsForEngineerRow[],
): { key: string; rows: SignalsForEngineerRow[] }[] {
  return rows.length === 0 ? [] : [{ key: "", rows: [...rows] }];
}

/**
 * SignalsForEngineer.observedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day and
 * the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatSignalsForEngineerObservedAt(value: SignalsForEngineerRow["observedAt"]): string {
  return formatDateTime(value);
}

/**
 * SignalDetailForEngineer.observedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day
 * and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatSignalDetailForEngineerObservedAt(value: SignalDetailForEngineerRow["observedAt"]): string {
  return formatDateTime(value);
}

/**
 * SignalDetailForEngineer.receivedAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default: the day
 * and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatSignalDetailForEngineerReceivedAt(value: SignalDetailForEngineerRow["receivedAt"]): string {
  return formatDateTime(value);
}

/**
 * SignalDetailForEngineer.returnedToNormalAt (datetime, ISO "2026-10-20T09:00:00Z") as the screen writes it. Default:
 * the day and the time in the app's time zone, "Tue 20 Oct · 11:00" in Europe/Copenhagen.
 */
export function formatSignalDetailForEngineerReturnedToNormalAt(value: SignalDetailForEngineerRow["returnedToNormalAt"]): string {
  return formatDateTime(value ?? "");
}
