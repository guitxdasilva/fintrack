import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isValidMuseToken, museUserId } from "@/lib/muse/auth";

export const runtime = "nodejs";

/** Names Muse can use in POST /api/muse/transactions: categories and cards. */
export async function GET(request: NextRequest) {
  if (!isValidMuseToken(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  const userId = await museUserId();
  if (!userId) {
    return NextResponse.json({ error: "Conta do Muse não configurada" }, { status: 503 });
  }

  const [categories, cards] = await Promise.all([
    prisma.category.findMany({
      where: { userId },
      select: { name: true, type: true },
      orderBy: { name: "asc" },
    }),
    prisma.card.findMany({ where: { userId }, select: { name: true }, orderBy: { name: "asc" } }),
  ]);

  return NextResponse.json({
    data: {
      expenseCategories: categories.filter((c) => c.type === "EXPENSE").map((c) => c.name),
      incomeCategories: categories.filter((c) => c.type === "INCOME").map((c) => c.name),
      cards: cards.map((c) => c.name),
      paymentTypes: ["PIX", "CARD", "CASH", "TRANSFER", "BANK_SLIP"],
    },
  });
}
