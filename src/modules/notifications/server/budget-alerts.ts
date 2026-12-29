import { after } from "next/server";
import { budgetUsage, type BudgetUsage } from "@/modules/budget/server/budget";
import { dateOnly, todayInBrazil } from "@/lib/dates";
import { roundMoney } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";
import { sendPush, type PushMessage } from "./send";

const THRESHOLDS = [50, 80, 100] as const;

const MONTHS = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

/** "yyyy-MM", `month` 0-based */
export function monthKey(year: number, month: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}`;
}

export interface PendingAlert {
  usage: BudgetUsage;
  /** Highest threshold newly reached: the one to notify */
  threshold: number;
  /** Every newly reached threshold, to record (lower ones are skipped once a higher one is sent) */
  reached: number[];
}

/** Thresholds reached and not notified yet, per category. */
export function pendingAlerts(usages: BudgetUsage[], alreadySent: Set<string>): PendingAlert[] {
  const out: PendingAlert[] = [];
  for (const usage of usages) {
    if (usage.budget <= 0) continue;
    const ratio = (usage.spent / usage.budget) * 100;
    const reached = THRESHOLDS.filter(
      (t) => ratio >= t && !alreadySent.has(`${usage.categoryId}:${t}`)
    );
    if (reached.length > 0) {
      out.push({ usage, threshold: Math.max(...reached), reached });
    }
  }
  return out;
}

export function budgetAlertMessage(
  { usage, threshold }: PendingAlert,
  month: string,
  isCurrentMonth: boolean
): PushMessage {
  const [year, m] = month.split("-").map(Number);
  const when = isCurrentMonth ? "este mês" : `em ${MONTHS[m - 1]}`;
  const icon = usage.categoryIcon ? `${usage.categoryIcon} ` : "";
  const spentOf = `${formatCurrency(usage.spent)} de ${formatCurrency(usage.budget)}`;
  const tag = `budget-${usage.categoryId}-${month}`;
  const url = `/budget?month=${m - 1}&year=${year}`;

  if (threshold >= 100) {
    const over = roundMoney(usage.spent - usage.budget);
    return {
      title: `🚨 ${icon}${usage.categoryName}: orçamento estourado`,
      body:
        over > 0
          ? `${spentOf} ${when} (${usage.percentage}%). ${formatCurrency(over)} acima do limite.`
          : `${spentOf} ${when}. O limite foi atingido.`,
      url,
      tag,
    };
  }

  const left = roundMoney(usage.budget - usage.spent);
  const mark = threshold >= 80 ? "⚠️" : "🟡";
  return {
    title: `${mark} ${icon}${usage.categoryName} chegou a ${usage.percentage}% do orçamento`,
    body: `${spentOf} ${when}. Restam ${formatCurrency(left)}.`,
    url,
    tag,
  };
}

/**
 * Notifies budgets that crossed 50%, 80% or 100% in the current month or the
 * next one (credit card purchases land on the next invoice). Each threshold
 * is sent once per category and month.
 */
async function checkBudgetAlerts(userId: string): Promise<number> {
  const devices = await prisma.pushDevice.count({ where: { userId, notifyBudget: true } });
  if (devices === 0) return 0;

  const today = todayInBrazil();
  const months = [0, 1].map((offset) => dateOnly(today.getUTCFullYear(), today.getUTCMonth() + offset, 1));
  let sent = 0;

  for (const [i, first] of months.entries()) {
    const year = first.getUTCFullYear();
    const month = first.getUTCMonth();
    const key = monthKey(year, month);

    const [{ budgets }, existing] = await Promise.all([
      budgetUsage(userId, year, month),
      prisma.budgetAlert.findMany({ where: { userId, month: key }, select: { categoryId: true, threshold: true } }),
    ]);
    const alreadySent = new Set(existing.map((a) => `${a.categoryId}:${a.threshold}`));

    for (const alert of pendingAlerts(budgets, alreadySent)) {
      // Record first: a concurrent request that loses the race sends nothing
      const created = await prisma.budgetAlert.createMany({
        data: alert.reached.map((threshold) => ({
          userId,
          categoryId: alert.usage.categoryId,
          month: key,
          threshold,
        })),
        skipDuplicates: true,
      });
      if (created.count === 0) continue;
      await sendPush(userId, budgetAlertMessage(alert, key, i === 0), { kind: "budget" });
      sent++;
    }
  }
  return sent;
}

/** Runs `checkBudgetAlerts` after the response is sent. */
export function checkBudgetAlertsLater(userId: string): void {
  try {
    after(() =>
      checkBudgetAlerts(userId).catch((error) =>
        console.error("Budget alerts failed", (error as Error).message)
      )
    );
  } catch {
    // outside a request (scripts, tests): nothing to do
  }
}
