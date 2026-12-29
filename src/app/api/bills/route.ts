import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/modules/auth/server/auth";
import { loadBills } from "@/modules/bills/server/bills-data";

/** The month's bills by due date: card invoices and other expenses to pay. */
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const now = new Date();
    const month = parseInt(searchParams.get("month") ?? String(now.getUTCMonth()));
    const year = parseInt(searchParams.get("year") ?? String(now.getUTCFullYear()));
    if (isNaN(month) || isNaN(year) || month < 0 || month > 11) {
      return NextResponse.json({ error: "Mês inválido" }, { status: 400 });
    }

    const { bills, summary } = await loadBills(session.user.id, month, year);
    return NextResponse.json({ data: { bills, summary } });
  } catch (error) {
    console.error("Error building bills:", error);
    return NextResponse.json({ error: "Erro ao buscar contas a pagar" }, { status: 500 });
  }
}
