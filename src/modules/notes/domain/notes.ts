import { dateOnly, isDateOnlyString, parseDateOnly } from "@/lib/dates";

/**
 * Comments about a period: a month (keyed by its day 1) or a week (Monday to
 * Sunday, keyed by its Monday); a period may have several. Keys are
 * "yyyy-MM-dd" calendar dates.
 */

export type NoteKind = "MONTH" | "WEEK";

export const NOTE_MAX_LENGTH = 500;

export interface PeriodNoteData {
  id: string;
  kind: NoteKind;
  /** "yyyy-MM-dd": day 1 of the month, or the week's Monday */
  start: string;
  text: string;
  author: string | null;
  createdAt: string;
  updatedAt: string;
}

const pad = (n: number) => String(n).padStart(2, "0");
const key = (year: number, month: number, day: number) => {
  const d = dateOnly(year, month, day);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
};

/** Day 1 of the month (`month` 0-based). */
export function monthKey(year: number, month: number): string {
  return key(year, month, 1);
}

/** Monday of the week that contains the date "yyyy-MM-dd". */
export function weekKey(date: string): string {
  const d = parseDateOnly(date);
  const sinceMonday = (d.getUTCDay() + 6) % 7;
  return key(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - sinceMonday);
}

/** Mondays of the weeks that have at least one day in the month. */
export function weeksOfMonth(year: number, month: number): string[] {
  const weeks: string[] = [];
  let monday = weekKey(monthKey(year, month));
  const last = key(year, month + 1, 0);
  while (monday <= last) {
    weeks.push(monday);
    const d = parseDateOnly(monday);
    monday = key(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 7);
  }
  return weeks;
}

/** "01/12 a 07/12" */
export function weekLabel(monday: string): string {
  const d = parseDateOnly(monday);
  const sunday = dateOnly(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 6);
  const fmt = (x: Date) => `${pad(x.getUTCDate())}/${pad(x.getUTCMonth() + 1)}`;
  return `${fmt(d)} a ${fmt(sunday)}`;
}

/**
 * Normalizes a period start: day 1 for a month, Monday for a week. Accepts
 * any day of the period. Null when the date is invalid.
 */
export function normalizeStart(kind: NoteKind, date: string): string | null {
  if (!isDateOnlyString(date)) return null;
  if (kind === "WEEK") return weekKey(date);
  const d = parseDateOnly(date);
  return monthKey(d.getUTCFullYear(), d.getUTCMonth());
}
