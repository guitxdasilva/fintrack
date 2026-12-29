import { formatDateOnlyUTC } from "@/lib/dates";
import { roundMoney, sumMoney } from "@/lib/money";
import { incomeOf, spendingOf } from "@/modules/transactions/domain/refunds";
import { stripInstallmentSuffix } from "@/modules/transactions/domain/series";

/** Transaction fields the Muse API reads. */
export interface MuseRow {
  id: string;
  amount: number;
  type: "INCOME" | "EXPENSE";
  description: string;
  date: Date;
  purchaseDate: Date | null;
  paid: boolean;
  isFixed: boolean;
  isRefund: boolean;
  installmentGroupId: string | null;
  installments: number | null;
  currentInstallment: number | null;
  paymentType: string | null;
  cardType: string | null;
  needsReview: boolean;
  author: string | null;
  source: string | null;
  category: { name: string } | null;
  card: { name: string } | null;
}

export const museRowSelect = {
  id: true,
  amount: true,
  type: true,
  description: true,
  date: true,
  purchaseDate: true,
  paid: true,
  isFixed: true,
  isRefund: true,
  installmentGroupId: true,
  installments: true,
  currentInstallment: true,
  paymentType: true,
  cardType: true,
  needsReview: true,
  author: true,
  source: true,
  category: { select: { name: true } },
  card: { select: { name: true } },
} as const;

const isInstallmentPurchase = (t: MuseRow) => !!t.installmentGroupId && !t.isFixed && !!t.installments;

/**
 * By purchase day, every installment of a purchase shares the same day: keep
 * one row per purchase, carrying the purchase's total.
 */
export function collapseInstallments(rows: MuseRow[]): MuseRow[] {
  const groups = new Map<string, MuseRow[]>();
  const out: MuseRow[] = [];
  for (const row of rows) {
    if (!isInstallmentPurchase(row)) {
      out.push(row);
      continue;
    }
    const list = groups.get(row.installmentGroupId!) ?? [];
    if (list.length === 0) out.push(row);
    list.push(row);
    groups.set(row.installmentGroupId!, list);
  }
  return out.map((row) => {
    if (!isInstallmentPurchase(row)) return row;
    const list = groups.get(row.installmentGroupId!)!;
    // Only part of the series may be loaded: estimate from the installment value
    const total = list.length >= row.installments! ? sumMoney(list, (r) => r.amount) : roundMoney(row.amount * row.installments!);
    return { ...row, amount: total, currentInstallment: null, description: stripInstallmentSuffix(row.description) };
  });
}

export function presentRow(t: MuseRow) {
  const series = isInstallmentPurchase(t);
  return {
    id: t.id,
    date: formatDateOnlyUTC(t.date),
    purchaseDate: t.purchaseDate ? formatDateOnlyUTC(t.purchaseDate) : null,
    description: series ? stripInstallmentSuffix(t.description) : t.description,
    amount: t.amount,
    type: t.isRefund ? "REFUND" : t.type,
    category: t.category?.name ?? null,
    paymentType: t.paymentType,
    card: t.card?.name ?? null,
    cardType: t.cardType,
    installment: series ? (t.currentInstallment ? `${t.currentInstallment}/${t.installments}` : `${t.installments}x`) : null,
    seriesId: t.installmentGroupId,
    fixed: t.isFixed,
    paid: t.paid,
    author: t.author,
    source: t.source ?? "APP",
    needsReview: t.needsReview,
  };
}

function groupSum(rows: MuseRow[], key: (t: MuseRow) => string, value: (t: MuseRow) => number) {
  const map = new Map<string, number>();
  for (const t of rows) {
    const v = value(t);
    if (v === 0) continue;
    map.set(key(t), (map.get(key(t)) ?? 0) + v);
  }
  return [...map]
    .map(([name, amount]) => ({ name, amount: roundMoney(amount) }))
    .filter((g) => g.amount !== 0)
    .sort((a, b) => b.amount - a.amount);
}

const PAYMENT_LABELS: Record<string, string> = {
  CASH: "Dinheiro",
  PIX: "PIX",
  CARD: "Cartão",
  TRANSFER: "Transferência",
  BANK_SLIP: "Boleto",
};

/** Totals of a set of rows: income, spending (net of refunds), and spending by category, person, card. */
export function totals(rows: MuseRow[]) {
  const income = sumMoney(rows, incomeOf);
  const expense = sumMoney(rows, spendingOf);
  return {
    income,
    expense,
    net: roundMoney(income - expense),
    count: rows.filter((t) => !t.isRefund).length,
    expenseByCategory: groupSum(rows, (t) => t.category?.name ?? "Sem categoria", spendingOf),
    expenseByAuthor: groupSum(rows, (t) => t.author ?? "Não informado", spendingOf),
    expenseByPayment: groupSum(
      rows,
      (t) => (t.card ? `${t.card.name}${t.cardType === "DEBIT" ? " (débito)" : ""}` : PAYMENT_LABELS[t.paymentType ?? ""] ?? "Não informado"),
      spendingOf
    ),
    incomeByCategory: groupSum(rows, (t) => t.category?.name ?? "Sem categoria", incomeOf),
  };
}
