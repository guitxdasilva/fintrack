import { prisma } from "@/lib/prisma";
import { monthRange } from "@/lib/dates";
import { roundMoney, sumMoney } from "@/lib/money";
import { spendingOf } from "@/modules/transactions/domain/refunds";

export interface BudgetUsage {
  categoryId: string;
  categoryName: string;
  categoryIcon: string | null;
  categoryColor: string;
  budget: number;
  spent: number;
  percentage: number;
}

/**
 * Spending against each category budget in a month (`month` 0-based).
 * Card purchases count in their invoice month (the stored `date`), and
 * refunds reduce what was spent.
 */
export async function budgetUsage(
  userId: string,
  year: number,
  month: number
): Promise<{ budgets: BudgetUsage[]; totalBudget: number; totalSpent: number }> {
  const categories = await prisma.category.findMany({
    where: { userId, type: "EXPENSE", budget: { not: null } },
    orderBy: { name: "asc" },
  });

  if (categories.length === 0) {
    return { budgets: [], totalBudget: 0, totalSpent: 0 };
  }

  const { start, end } = monthRange(year, month);
  const movements = await prisma.transaction.findMany({
    where: {
      userId,
      OR: [{ type: "EXPENSE" }, { isRefund: true }],
      date: { gte: start, lte: end },
      categoryId: { in: categories.map((c) => c.id) },
    },
    select: { categoryId: true, amount: true, type: true, isRefund: true },
  });

  const spentMap = new Map<string, number>();
  for (const e of movements) {
    spentMap.set(e.categoryId, (spentMap.get(e.categoryId) || 0) + spendingOf(e));
  }

  const budgets = categories.map((cat) => {
    const spent = roundMoney(spentMap.get(cat.id) || 0);
    const budget = cat.budget!;
    return {
      categoryId: cat.id,
      categoryName: cat.name,
      categoryIcon: cat.icon,
      categoryColor: cat.color,
      budget,
      spent,
      percentage: budget > 0 ? Math.round((spent / budget) * 100) : 0,
    };
  });

  return {
    budgets,
    totalBudget: sumMoney(budgets, (b) => b.budget),
    totalSpent: sumMoney(budgets, (b) => b.spent),
  };
}
