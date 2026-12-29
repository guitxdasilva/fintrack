import type { ProjectionMonth } from "../domain/projection";

const SHORT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const LONG = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

/** "Nov/26" */
export function shortMonth(m: Pick<ProjectionMonth, "month" | "year">): string {
  return `${SHORT[m.month]}/${String(m.year).slice(2)}`;
}

/** "Novembro 2026" */
export function longMonth(m: Pick<ProjectionMonth, "month" | "year">): string {
  return `${LONG[m.month]} ${m.year}`;
}

/** The line series: projected balance when known, otherwise the cumulative result. */
export function lineValue(m: ProjectionMonth): number {
  return m.balance ?? m.cumulative;
}

export function hasBalance(months: ProjectionMonth[]): boolean {
  return months.length > 0 && months[0].balance !== null;
}

export function totalIncome(m: ProjectionMonth): number {
  return m.income.committed + m.income.estimated;
}

/**
 * Recharts rows: the month unchanged (the tooltip reads its breakdown)
 * plus the line value and the axis label.
 */
export function chartRows(months: ProjectionMonth[]) {
  return months.map((m) => ({ ...m, line: lineValue(m), label: shortMonth(m) }));
}

/** Validated pair (CVD-safe, light & dark): positive / negative result, cumulative line. */
export const PROJECTION_COLORS = {
  positive: "#0d9488",
  negative: "#dc2626",
  cumulative: "#6366f1",
};
