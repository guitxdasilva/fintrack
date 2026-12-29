import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { budgetUsage } from "@/modules/budget/server/budget";
import { loadBills } from "@/modules/bills/server/bills-data";
import { formatDateOnlyUTC, todayInBrazil } from "@/lib/dates";
import { roundMoney, sumMoney } from "@/lib/money";
import { withMuse } from "@/modules/muse/server/auth";
import { parsePeriod, periodWhere } from "@/modules/muse/domain/period";
import { collapseInstallments, museRowSelect, totals, type MuseRow } from "@/modules/muse/domain/present";
import { monthKey, weekKey } from "@/modules/notes/domain/notes";
import { listNotes } from "@/modules/notes/server/notes-data";

export const runtime = "nodejs";

/**
 * Closing of a period: income, spending by category, person and card.
 * For a month (month=YYYY-MM, default the current one) also budgets, card
 * invoices, bills still to pay and income still expected.
 * period=week[&date] or from&to: by purchase day.
 * `notes`: what the family wrote about the months and weeks in the period.
 */
export function GET(request: NextRequest) {
  return withMuse(request, async ({ userId }) => {
    const today = todayInBrazil();
    const period = parsePeriod(request.nextUrl.searchParams, today);
    if ("error" in period) return NextResponse.json({ error: period.error }, { status: 400 });

    let rows = (await prisma.transaction.findMany({
      where: { userId, ...periodWhere(period) },
      select: museRowSelect,
    })) as MuseRow[];
    if (period.kind === "range") rows = collapseInstallments(rows);

    // Notes of the month and the week containing the first day, and every period starting inside
    const first = formatDateOnlyUTC(period.start);
    const notesFrom = [monthKey(period.start.getUTCFullYear(), period.start.getUTCMonth()), weekKey(first)].sort()[0];
    const notes = await listNotes(userId, notesFrom, formatDateOnlyUTC(period.end));

    const base = {
      period: {
        kind: period.kind,
        label: period.label,
        from: formatDateOnlyUTC(period.start),
        to: formatDateOnlyUTC(period.end),
      },
      ...totals(rows),
      notes: notes.map(({ id, kind, start, text, author, createdAt }) => ({ id, kind, start, text, author, createdAt })),
    };
    if (period.kind !== "month") return NextResponse.json({ data: base });

    const todayKey = formatDateOnlyUTC(today);
    const [budget, bills] = await Promise.all([
      budgetUsage(userId, period.year, period.month),
      loadBills(userId, period.month, period.year),
    ]);

    // Income dated after today: still to come (e.g. a fixed salary)
    const expected = rows.filter((t) => t.type === "INCOME" && !t.isRefund && formatDateOnlyUTC(t.date) > todayKey);
    const incomeExpected = sumMoney(expected, (t) => t.amount);

    return NextResponse.json({
      data: {
        ...base,
        incomeReceived: roundMoney(base.income - incomeExpected),
        incomeExpected,
        incomeExpectedItems: expected.map((t) => ({
          description: t.description,
          amount: t.amount,
          date: formatDateOnlyUTC(t.date),
          fixed: t.isFixed,
        })),
        budgets: budget.budgets
          .map((b) => ({
            category: b.categoryName,
            budget: b.budget,
            spent: b.spent,
            remaining: roundMoney(b.budget - b.spent),
            percentage: b.percentage,
            status: b.percentage >= 100 ? "OVER" : b.percentage >= 80 ? "WARNING" : "OK",
          }))
          .sort((a, b) => b.percentage - a.percentage),
        invoices: bills.bills
          .filter((b) => b.kind === "invoice")
          .map((b) => ({ card: b.title.replace(/^Fatura /, ""), amount: b.amount, pending: b.pending, dueDate: b.dueDate, paid: b.paid })),
        bills: bills.summary,
      },
    });
  });
}
