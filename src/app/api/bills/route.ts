import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDateOnly, monthRange, todayInBrazil } from "@/lib/dates";
import { getInvoicePeriod } from "@/lib/invoice";
import { buildBills, type BillTransaction } from "@/lib/bills";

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

/** The month's bills by due date: card invoices and other expenses to pay. */
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }
    const userId = session.user.id;

    const { searchParams } = new URL(request.url);
    const now = new Date();
    const month = parseInt(searchParams.get("month") ?? String(now.getUTCMonth()));
    const year = parseInt(searchParams.get("year") ?? String(now.getUTCFullYear()));
    if (isNaN(month) || isNaN(year) || month < 0 || month > 11) {
      return NextResponse.json({ error: "Mês inválido" }, { status: 400 });
    }

    const cards = await prisma.card.findMany({ where: { userId }, orderBy: { createdAt: "asc" } });
    // Same period as the invoice screen: by closing day, or the calendar month
    const periods = cards.map((card) =>
      card.closingDayType && card.closingDayValue
        ? getInvoicePeriod(card.closingDayType, card.closingDayValue, month, year)
        : monthRange(year, month)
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

    const { bills, summary } = buildBills(
      cards.map((card) => ({
        id: card.id,
        name: card.name,
        icon: card.icon,
        dueDay: card.dueDay,
        rows: cardRows.filter((t) => t.cardId === card.id) as BillTransaction[],
      })),
      others as BillTransaction[],
      { month, year },
      formatDateOnly(todayInBrazil())
    );

    return NextResponse.json({ data: { bills, summary } });
  } catch (error) {
    console.error("Error building bills:", error);
    return NextResponse.json({ error: "Erro ao buscar contas a pagar" }, { status: 500 });
  }
}
