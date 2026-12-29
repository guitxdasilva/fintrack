import { roundMoney } from "@/lib/money";
import { stripInstallmentSuffix } from "@/modules/transactions/domain/series";

/**
 * What is already committed in the projected months, item by item: each
 * installment purchase and each fixed income/expense (both are series that
 * share an `installmentGroupId`), plus how the first month stands (paid vs
 * still to pay).
 */

export interface CommitmentRow {
  amount: number;
  type: "INCOME" | "EXPENSE";
  description: string;
  date: Date;
  isFixed: boolean;
  isRefund: boolean;
  paid: boolean;
  installmentGroupId: string | null;
  installments: number | null;
  currentInstallment: number | null;
  category: { name: string; icon: string | null; color: string } | null;
  card: { name: string } | null;
}

export interface MonthRef {
  month: number;
  year: number;
}

export interface CommitmentSeries {
  id: string;
  kind: "installments" | "fixed";
  type: "INCOME" | "EXPENSE";
  description: string;
  category: CommitmentRow["category"];
  cardName: string | null;
  /** Amount in each projected month (0 when the series has nothing there). */
  amounts: number[];
  /** Installment purchases only. */
  installments: {
    total: number;
    /** Installment number in the first month it appears in the window. */
    firstInWindow: number;
    /** Month of the last installment (may be after the window). */
    endsAt: MonthRef;
    /** Still to pay from the first projected month on, including after the window. */
    remaining: number;
  } | null;
}

export interface Commitments {
  series: CommitmentSeries[];
  /** Installments whose last payment falls in each month: that amount is free from the next month on. */
  endingInstallments: number[];
  /** First projected month: expenses already paid and still to pay. */
  current: { paidExpense: number; pendingExpense: number; pendingCount: number };
}

const monthIndex = (year: number, month: number) => year * 12 + month;
const fromIndex = (idx: number): MonthRef => ({ month: idx % 12, year: Math.floor(idx / 12) });

/**
 * @param rows every transaction dated in the projected months
 *   (`start` through `monthCount` months later).
 */
export function buildCommitments(rows: CommitmentRow[], start: MonthRef, monthCount: number): Commitments {
  const startIdx = monthIndex(start.year, start.month);
  const groups = new Map<string, { row: CommitmentRow; offset: number }[]>();
  let paidExpense = 0;
  let pendingExpense = 0;
  let pendingCount = 0;

  for (const row of rows) {
    const offset = monthIndex(row.date.getUTCFullYear(), row.date.getUTCMonth()) - startIdx;
    if (offset < 0 || offset >= monthCount || row.isRefund) continue;

    if (offset === 0 && row.type === "EXPENSE") {
      if (row.paid) paidExpense += row.amount;
      else {
        pendingExpense += row.amount;
        pendingCount++;
      }
    }

    if (!row.installmentGroupId) continue;
    const list = groups.get(row.installmentGroupId) ?? [];
    list.push({ row, offset });
    groups.set(row.installmentGroupId, list);
  }

  const endingInstallments = new Array<number>(monthCount).fill(0);
  const series: CommitmentSeries[] = [];

  for (const [id, members] of groups) {
    members.sort((a, b) => a.offset - b.offset);
    const first = members[0].row;
    const last = members[members.length - 1];
    const amounts = new Array<number>(monthCount).fill(0);
    for (const { row, offset } of members) amounts[offset] = roundMoney(amounts[offset] + row.amount);

    const kind = first.isFixed || !first.installments ? "fixed" : "installments";
    let installments: CommitmentSeries["installments"] = null;

    if (kind === "installments") {
      const total = first.installments!;
      const firstInWindow = first.currentInstallment ?? 1;
      const lastNumber = last.row.currentInstallment ?? firstInWindow + members.length - 1;
      const afterWindow = Math.max(0, total - lastNumber);
      const endsIdx = startIdx + last.offset + afterWindow;
      const inWindow = amounts.reduce((sum, a) => sum + a, 0);
      installments = {
        total,
        firstInWindow,
        endsAt: fromIndex(endsIdx),
        remaining: roundMoney(inWindow + afterWindow * last.row.amount),
      };
      const endOffset = endsIdx - startIdx;
      if (endOffset < monthCount) {
        endingInstallments[endOffset] = roundMoney(endingInstallments[endOffset] + last.row.amount);
      }
    }

    series.push({
      id,
      kind,
      type: first.type,
      description: stripInstallmentSuffix(first.description),
      category: first.category,
      cardName: first.card?.name ?? null,
      amounts,
      installments,
    });
  }

  const endKey = (s: CommitmentSeries) =>
    s.installments ? monthIndex(s.installments.endsAt.year, s.installments.endsAt.month) : Infinity;
  const peak = (s: CommitmentSeries) => Math.max(...s.amounts);
  series.sort(
    (a, b) =>
      (a.type === b.type ? 0 : a.type === "INCOME" ? -1 : 1) ||
      endKey(a) - endKey(b) ||
      peak(b) - peak(a) ||
      a.description.localeCompare(b.description)
  );

  return {
    series,
    endingInstallments,
    current: {
      paidExpense: roundMoney(paidExpense),
      pendingExpense: roundMoney(pendingExpense),
      pendingCount,
    },
  };
}
