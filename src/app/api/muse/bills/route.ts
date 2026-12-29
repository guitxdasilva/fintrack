import { NextRequest, NextResponse } from "next/server";
import { loadBills } from "@/modules/bills/server/bills-data";
import { billCheckpoints } from "@/modules/bills/domain/bills";
import { todayInBrazil } from "@/lib/dates";
import { withMuse } from "@/modules/muse/server/auth";
import { parsePeriod } from "@/modules/muse/domain/period";

export const runtime = "nodejs";

/**
 * Bills of a month (month=YYYY-MM, default the current one) by due date:
 * card invoices on the card's due day, fixed bills, installments, boletos and
 * scheduled expenses; how much to pay up to each date; and each card's
 * closing and due day.
 */
export function GET(request: NextRequest) {
  return withMuse(request, async ({ userId }) => {
    const period = parsePeriod(request.nextUrl.searchParams, todayInBrazil());
    if ("error" in period) return NextResponse.json({ error: period.error }, { status: 400 });
    if (period.kind !== "month") {
      return NextResponse.json({ error: "Use month=AAAA-MM" }, { status: 400 });
    }

    const { bills, summary, cards } = await loadBills(userId, period.month, period.year);
    const present = (b: (typeof bills)[number]) => ({
      title: b.title,
      kind: b.kind === "invoice" ? "CARD_INVOICE" : "BILL",
      details: b.details,
      dueDate: b.dueDate,
      amount: b.amount,
      pending: b.pending,
      paid: b.paid,
      overdue: b.overdue,
      dueDayMissing: b.dueDayMissing,
      transactionId: b.transactionId,
    });

    return NextResponse.json({
      data: {
        month: period.label,
        summary,
        byDueDate: billCheckpoints(bills).map((cp) => ({
          dueDate: cp.dueDate,
          pending: cp.pending,
          pendingUpToThisDate: cp.cumulative,
          bills: cp.bills.map(present),
        })),
        cards: cards.map(({ name, dueDay, closingDay, invoicePeriod }) => ({ name, dueDay, closingDay, invoicePeriod })),
      },
    });
  });
}
