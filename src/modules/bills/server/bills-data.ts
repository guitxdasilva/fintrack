import { prisma } from "@/lib/prisma";
import { formatDateOnlyUTC, monthRange, todayInBrazil } from "@/lib/dates";
import { getInvoicePeriod } from "@/modules/cards/domain/invoice";
import { buildBills, type BillTransaction } from "../domain/bills";

const select = {
  id: true,
  amount: true,
  type: true,
  description: true,
  date: true,
  paid: true,
  isFixed: true,
  isRefund: true,
  installmentGroupId: true,
  installments: true,
  currentInstallment: true,
  paymentType: true,
  cardId: true,
  category: { select: { name: true, icon: true, color: true } },
} as const;

/**
 * The month's bills (`month` 0-based): each card's invoice, over the same
 * period as the invoice screen, and the other expenses to pay. Also returns
 * each card's closing day and invoice period for the month.
 */
export async function loadBills(userId: string, month: number, year: number) {
  const cards = await prisma.card.findMany({ where: { userId }, orderBy: { createdAt: "asc" } });
  const periods = cards.map((card) =>
    card.closingDayType && card.closingDayValue
      ? getInvoicePeriod(card.closingDayType, card.closingDayValue, month, year)
      : { ...monthRange(year, month), effectiveClosing: null }
  );
  const { start, end } = monthRange(year, month);

  const [cardRows, others] = await Promise.all([
    cards.length
      ? prisma.transaction.findMany({
          where: {
            userId,
            OR: cards.map((card, i) => ({
              cardId: card.id,
              date: { gte: periods[i].start, lte: periods[i].end },
            })),
          },
          select,
        })
      : Promise.resolve([]),
    prisma.transaction.findMany({
      where: { userId, cardId: null, type: "EXPENSE", date: { gte: start, lte: end } },
      select,
    }),
  ]);

  const result = buildBills(
    cards.map((card) => ({
      id: card.id,
      name: card.name,
      icon: card.icon,
      dueDay: card.dueDay,
      rows: cardRows.filter((t) => t.cardId === card.id) as BillTransaction[],
    })),
    others as BillTransaction[],
    { month, year },
    formatDateOnlyUTC(todayInBrazil())
  );

  return {
    ...result,
    cards: cards.map((card, i) => ({
      id: card.id,
      name: card.name,
      dueDay: card.dueDay,
      /** Day this month's invoice closes; null without a closing day. */
      closingDay: periods[i].effectiveClosing,
      invoicePeriod: { from: formatDateOnlyUTC(periods[i].start), to: formatDateOnlyUTC(periods[i].end) },
    })),
  };
}
