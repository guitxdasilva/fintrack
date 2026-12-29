import { budgetUsage, type BudgetUsage } from "@/modules/budget/server/budget";
import { todayInBrazil } from "@/lib/dates";
import { roundMoney } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { spendingOf } from "@/modules/transactions/domain/refunds";
import { formatCurrency } from "@/lib/utils";
import { sendPush, type PushMessage } from "./send";

const DAY = 24 * 60 * 60 * 1000;

/** "Lazer 95% · Mercado 60% 🚨 Transporte 110%": fullest budgets first. */
export function budgetsLine(budgets: BudgetUsage[], max = 4): string {
  return [...budgets]
    .filter((b) => b.budget > 0)
    .sort((a, b) => b.spent / b.budget - a.spent / a.budget)
    .slice(0, max)
    .map((b) => `${b.percentage >= 100 ? "🚨 " : b.percentage >= 80 ? "⚠️ " : ""}${b.categoryName} ${b.percentage}%`)
    .join(" · ");
}

export function weeklySummaryMessage(weekSpent: number, budgets: BudgetUsage[]): PushMessage {
  const line = budgetsLine(budgets);
  return {
    title: `📊 Semana: ${formatCurrency(weekSpent)} gastos`,
    body: line ? `Orçamentos do mês: ${line}` : "Defina orçamentos nas categorias para acompanhar aqui.",
    url: "/budget",
    tag: "weekly-summary",
  };
}

/**
 * What was bought in the last 7 days (by purchase date: a credit purchase
 * counts when it happened, not on its invoice), minus refunds.
 */
async function spentLastWeek(userId: string, today: Date): Promise<number> {
  const end = new Date(today.getTime() + DAY / 2); // end of today (dates are at 12:00 UTC)
  const start = new Date(today.getTime() - 6 * DAY - DAY / 2);
  const rows = await prisma.transaction.findMany({
    where: {
      userId,
      AND: [
        { OR: [{ type: "EXPENSE" }, { isRefund: true }] },
        {
          OR: [
            { purchaseDate: { gte: start, lt: end } },
            { purchaseDate: null, date: { gte: start, lt: end } },
          ],
        },
      ],
    },
    select: { amount: true, type: true, isRefund: true },
  });
  return roundMoney(rows.reduce((sum, r) => sum + spendingOf(r), 0));
}

/** Sends the weekly summary to every account with a device. Returns accounts notified. */
export async function sendWeeklySummaries(): Promise<number> {
  const today = todayInBrazil();
  const users = await prisma.pushDevice.findMany({
    where: { notifyWeekly: true },
    distinct: ["userId"],
    select: { userId: true },
  });

  let notified = 0;
  for (const { userId } of users) {
    const [weekSpent, { budgets }] = await Promise.all([
      spentLastWeek(userId, today),
      budgetUsage(userId, today.getUTCFullYear(), today.getUTCMonth()),
    ]);
    if ((await sendPush(userId, weeklySummaryMessage(weekSpent, budgets), { kind: "weekly" })) > 0) notified++;
  }
  return notified;
}
