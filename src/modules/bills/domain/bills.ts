import { daysInMonth, formatDateOnlyUTC, dateOnly } from "@/lib/dates";
import { roundMoney, sumMoney } from "@/lib/money";
import { totalSpending } from "@/modules/transactions/domain/refunds";
import { stripInstallmentSuffix } from "@/modules/transactions/domain/series";

/**
 * What has to be paid in a month and by when:
 *   - one bill per card invoice, due on the card's `dueDay` in the invoice's
 *     own month; its amount is the invoice total (purchases minus refunds);
 *   - each other expense: fixed bills, installments outside a card, boletos,
 *     and anything dated later than today (scheduled). Plain past spending
 *     (a PIX at the bakery) is not a bill: it is already paid by nature.
 */

export interface BillTransaction {
  id: string;
  amount: number;
  type: "INCOME" | "EXPENSE";
  description: string;
  date: Date;
  paid: boolean;
  isFixed: boolean;
  isRefund: boolean;
  installmentGroupId: string | null;
  installments: number | null;
  currentInstallment: number | null;
  paymentType: string | null;
  cardId: string | null;
  category: { name: string; icon: string | null; color: string } | null;
}

export interface BillCard {
  id: string;
  name: string;
  icon: string | null;
  dueDay: number | null;
  /** Rows of this card's invoice for the month (same period as the invoice screen). */
  rows: BillTransaction[];
}

export interface Bill {
  key: string;
  kind: "invoice" | "bill";
  title: string;
  /** Card name, category, "3/10"… */
  details: string;
  icon: string;
  color: string | null;
  /** "yyyy-MM-dd" */
  dueDate: string;
  amount: number;
  /** Still to pay (0 when paid). */
  pending: number;
  paid: boolean;
  /** Due before today and not paid. */
  overdue: boolean;
  /** Invoice whose card has no due day: placed on the month's last day. */
  dueDayMissing: boolean;
  cardId: string | null;
  transactionId: string | null;
  /** Purchases in the invoice. */
  count: number;
}

export interface BillsSummary {
  total: number;
  paid: number;
  pending: number;
  overdue: number;
}

/** Whether an expense is a bill to pay rather than spending that already happened. */
function isBillLike(t: BillTransaction): boolean {
  return t.isFixed || !!t.installmentGroupId || t.paymentType === "BANK_SLIP";
}

export function buildBills(
  cards: BillCard[],
  others: BillTransaction[],
  month: { month: number; year: number },
  today: string
): { bills: Bill[]; summary: BillsSummary } {
  const lastDay = daysInMonth(month.year, month.month);
  const bills: Bill[] = [];

  for (const card of cards) {
    const amount = totalSpending(card.rows);
    if (amount <= 0) continue;
    const expenses = card.rows.filter((t) => t.type === "EXPENSE");
    const paidSum = sumMoney(expenses.filter((t) => t.paid), (t) => t.amount);
    const paid = expenses.every((t) => t.paid);
    const pending = paid ? 0 : Math.max(0, roundMoney(amount - paidSum));
    const day = Math.min(card.dueDay ?? lastDay, lastDay);
    const dueDate = formatDateOnlyUTC(dateOnly(month.year, month.month, day));

    bills.push({
      key: `card:${card.id}`,
      kind: "invoice",
      title: `Fatura ${card.name}`,
      details: `${expenses.length} ${expenses.length === 1 ? "compra" : "compras"}`,
      icon: card.icon || "💳",
      color: null,
      dueDate,
      amount,
      pending,
      paid: pending === 0,
      overdue: pending > 0 && dueDate < today,
      dueDayMissing: card.dueDay == null,
      cardId: card.id,
      transactionId: null,
      count: expenses.length,
    });
  }

  for (const t of others) {
    if (t.type !== "EXPENSE" || t.isRefund) continue;
    const dueDate = formatDateOnlyUTC(t.date);
    if (!isBillLike(t) && dueDate <= today) continue;

    const details = [t.category?.name ?? "Sem categoria"];
    if (t.installments && !t.isFixed) details.push(`${t.currentInstallment}/${t.installments}`);
    if (t.isFixed) details.push("Fixa");

    bills.push({
      key: t.id,
      kind: "bill",
      title: t.installments && !t.isFixed ? stripInstallmentSuffix(t.description) : t.description,
      details: details.join(" · "),
      icon: t.category?.icon || "📄",
      color: t.category?.color ?? null,
      dueDate,
      amount: t.amount,
      pending: t.paid ? 0 : t.amount,
      paid: t.paid,
      overdue: !t.paid && dueDate < today,
      dueDayMissing: false,
      cardId: null,
      transactionId: t.id,
      count: 1,
    });
  }

  bills.sort(
    (a, b) =>
      a.dueDate.localeCompare(b.dueDate) ||
      (a.kind === b.kind ? 0 : a.kind === "invoice" ? -1 : 1) ||
      b.amount - a.amount
  );

  return {
    bills,
    summary: {
      total: sumMoney(bills, (b) => b.amount),
      paid: roundMoney(sumMoney(bills, (b) => b.amount) - sumMoney(bills, (b) => b.pending)),
      pending: sumMoney(bills, (b) => b.pending),
      overdue: sumMoney(bills.filter((b) => b.overdue), (b) => b.pending),
    },
  };
}

export interface BillCheckpoint {
  dueDate: string;
  bills: Bill[];
  /** Still to pay on this date. */
  pending: number;
  /** Still to pay up to and including this date. */
  cumulative: number;
}

/** Bills grouped by due date, with how much must be paid up to each date. */
export function billCheckpoints(bills: Bill[]): BillCheckpoint[] {
  const checkpoints: BillCheckpoint[] = [];
  let cumulative = 0;
  for (const bill of bills) {
    let current = checkpoints[checkpoints.length - 1];
    if (!current || current.dueDate !== bill.dueDate) {
      current = { dueDate: bill.dueDate, bills: [], pending: 0, cumulative };
      checkpoints.push(current);
    }
    current.bills.push(bill);
    current.pending = roundMoney(current.pending + bill.pending);
    cumulative = roundMoney(cumulative + bill.pending);
    current.cumulative = cumulative;
  }
  return checkpoints;
}
