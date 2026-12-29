import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/modules/auth/server/auth";
import { budgetUsage } from "@/modules/budget/server/budget";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const paramMonth = searchParams.get("month");
    const paramYear = searchParams.get("year");

    const now = new Date();
    const targetYear = paramYear ? parseInt(paramYear) : now.getUTCFullYear();
    const targetMonth = paramMonth ? parseInt(paramMonth) : now.getUTCMonth();

    const data = await budgetUsage(session.user.id, targetYear, targetMonth);
    return NextResponse.json({ data });
  } catch {
    return NextResponse.json(
      { error: "Erro ao buscar orçamentos" },
      { status: 500 }
    );
  }
}
