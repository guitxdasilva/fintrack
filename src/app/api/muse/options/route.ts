import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withMuse } from "@/modules/muse/server/auth";

export const runtime = "nodejs";

/**
 * Names Muse can use in the other routes: categories, cards (with closing
 * and due day), people of the account, and who is calling.
 */
export function GET(request: NextRequest) {
  return withMuse(request, async ({ userId, author }) => {
    const [categories, cards, people] = await Promise.all([
      prisma.category.findMany({
        where: { userId },
        select: { name: true, type: true, budget: true },
        orderBy: { name: "asc" },
      }),
      prisma.card.findMany({
        where: { userId },
        select: { name: true, closingDayType: true, closingDayValue: true, dueDay: true },
        orderBy: { name: "asc" },
      }),
      prisma.museToken.findMany({ where: { userId }, select: { label: true }, distinct: ["label"] }),
    ]);

    return NextResponse.json({
      data: {
        you: author,
        people: people.map((p) => p.label),
        expenseCategories: categories
          .filter((c) => c.type === "EXPENSE")
          .map((c) => ({ name: c.name, monthlyBudget: c.budget })),
        incomeCategories: categories.filter((c) => c.type === "INCOME").map((c) => c.name),
        cards: cards.map((c) => ({
          name: c.name,
          dueDay: c.dueDay,
          closing:
            c.closingDayType === "BEFORE_END"
              ? `${c.closingDayValue} dias antes do fim do mês`
              : c.closingDayValue
                ? `dia ${c.closingDayValue}`
                : null,
        })),
        paymentTypes: ["PIX", "CARD", "CASH", "TRANSFER", "BANK_SLIP"],
      },
    });
  });
}
