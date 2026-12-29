import { dateOnly, formatDateOnlyUTC, isDateOnlyString, monthRange, parseDateOnly } from "@/lib/dates";
import { fold } from "@/modules/quick-entry/domain/fold";

/**
 * Periods in the Muse API, in plain calendar terms:
 *   - month=YYYY-MM (1-based month): by the app's convention, card
 *     purchases count in their invoice month;
 *   - from/to=YYYY-MM-DD or period=week (Monday to Sunday of `date`, or of
 *     today): by the day the money was spent (a card purchase's purchase day).
 */

export type Period =
  | { kind: "month"; month: number; year: number; start: Date; end: Date; label: string }
  | { kind: "range"; start: Date; end: Date; label: string };

const MONTHS = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

function endOfDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1) - 1);
}

function monthPeriod(year: number, month: number): Period {
  const { start, end } = monthRange(year, month);
  return { kind: "month", month, year, start, end, label: `${MONTHS[month]} de ${year}` };
}

function rangePeriod(from: Date, to: Date): Period {
  const start = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()));
  return { kind: "range", start, end: endOfDay(to), label: `${formatDateOnlyUTC(from)} a ${formatDateOnlyUTC(to)}` };
}

/** Period from query params, or an error message. `today` is a calendar date. */
export function parsePeriod(params: URLSearchParams, today: Date): Period | { error: string } {
  const month = params.get("month");
  const from = params.get("from");
  const to = params.get("to");
  const period = params.get("period");

  if (month) {
    const match = month.match(/^(\d{4})-(\d{2})$/);
    const m = match ? Number(match[2]) : 0;
    if (!match || m < 1 || m > 12) return { error: "month deve estar no formato AAAA-MM" };
    return monthPeriod(Number(match[1]), m - 1);
  }

  if (from || to) {
    if (!from || !to || !isDateOnlyString(from) || !isDateOnlyString(to)) {
      return { error: "from e to devem estar no formato AAAA-MM-DD" };
    }
    if (from > to) return { error: "from deve ser antes de to" };
    return rangePeriod(parseDateOnly(from), parseDateOnly(to));
  }

  if (period === "week") {
    const date = params.get("date");
    if (date && !isDateOnlyString(date)) return { error: "date deve estar no formato AAAA-MM-DD" };
    const day = date ? parseDateOnly(date) : today;
    const sinceMonday = (day.getUTCDay() + 6) % 7;
    const monday = dateOnly(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate() - sinceMonday);
    const sunday = dateOnly(monday.getUTCFullYear(), monday.getUTCMonth(), monday.getUTCDate() + 6);
    return rangePeriod(monday, sunday);
  }

  return monthPeriod(today.getUTCFullYear(), today.getUTCMonth());
}

/**
 * Prisma `where` for the period: by `date` for a month, by the purchase day
 * otherwise (purchaseDate when set, else date).
 */
export function periodWhere(period: Period) {
  const range = { gte: period.start, lte: period.end };
  if (period.kind === "month") return { date: range };
  return { OR: [{ purchaseDate: range }, { purchaseDate: null, date: range }] };
}

/** Finds a name among options: exact (ignoring case and accents), then by prefix either way. */
export function findByName<T extends { name: string }>(items: T[], name: string): T | null {
  const wanted = fold(name);
  if (!wanted) return null;
  return (
    items.find((i) => fold(i.name) === wanted) ??
    items.find((i) => fold(i.name).startsWith(wanted) || wanted.startsWith(fold(i.name))) ??
    null
  );
}
