import { prisma } from "@/lib/prisma";
import { parseDateOnly } from "@/lib/dates";
import { matchCategory } from "@/modules/transactions/import/category-matcher";
import { buildTransactionRows } from "@/modules/transactions/domain/build";
import { checkBudgetAlertsLater } from "@/modules/notifications/server/budget-alerts";
import type { Category } from "@/types";
import { takeCategoryName } from "../domain/category";
import type { QuickEntry } from "../domain/parse";
import { fold } from "../domain/fold";
import { matchRule } from "../domain/rules";

/**
 * Saving a quick entry (WhatsApp message or a Muse call): picks the card and
 * the category, writes the rows marked for review and checks budgets.
 */

export { fold };

export type QuickCard = {
  id: string;
  name: string;
  closingDayType: string | null;
  closingDayValue: number | null;
};

export function userCards(userId: string): Promise<QuickCard[]> {
  return prisma.card.findMany({
    where: { userId },
    select: { id: true, name: true, closingDayType: true, closingDayValue: true },
  });
}

/** Card for a card purchase that did not name one: the only card, or the most used. */
async function defaultCardId(userId: string, cardType: string, cards: { id: string }[]): Promise<string | null> {
  if (cards.length <= 1) return cards[0]?.id ?? null;
  const [mostUsed] = await prisma.transaction.groupBy({
    by: ["cardId"],
    where: { userId, cardType, cardId: { not: null } },
    _count: { cardId: true },
    orderBy: { _count: { cardId: "desc" } },
    take: 1,
  });
  return mostUsed?.cardId ?? cards[0].id;
}

/**
 * Category and final description. In order: the category named with
 * "categoria X" (by name, or the one its keywords point to); a learned rule
 * ("bourbon" → Mercado); a category name
 * among the description words, which then leaves the description ("Galeto
 * Lazer" → "Galeto" in Lazer); the one the description suggests; "Outros".
 */
async function pickCategory(
  userId: string,
  type: "INCOME" | "EXPENSE",
  description: string,
  hint: string | null
) {
  const categories = await prisma.category.findMany({
    where: { userId, type },
    orderBy: { createdAt: "asc" },
  });
  if (categories.length === 0) return null;
  const asCategories = categories as unknown as Category[];
  const byId = (id: string | null) => categories.find((c) => c.id === id);

  if (hint) {
    const wanted = fold(hint);
    const named =
      categories.find((c) => fold(c.name) === wanted) ??
      categories.find((c) => fold(c.name).startsWith(wanted) || wanted.startsWith(fold(c.name)));
    const category = named ?? byId(matchCategory(hint, asCategories));
    if (category) return { category, description };
  }

  const rules = await prisma.categoryRule.findMany({
    where: { userId, category: { type } },
    select: { pattern: true, categoryId: true },
  });
  const rule = byId(matchRule(description, rules)?.categoryId ?? null);
  if (rule) return { category: rule, description };

  const inText = takeCategoryName(description, categories);
  const named = byId(inText.categoryId);
  if (named) return { category: named, description: inText.description };

  const matched = matchCategory(description, asCategories);
  const category =
    categories.find((c) => c.id === matched) ??
    categories.find((c) => fold(c.name) === "outros") ??
    categories[0];
  return { category, description };
}

export type SaveResult =
  | { ok: false; error: string }
  | {
      ok: true;
      /** Transaction id, or the installment group id of a series. */
      createdRef: string;
      entry: QuickEntry;
      category: { id: string; name: string };
      card: { id: string; name: string } | null;
    };

export async function saveQuickEntry(
  userId: string,
  draft: QuickEntry,
  cards: QuickCard[],
  source: "WHATSAPP" | "MUSE",
  author: string | null = null
): Promise<SaveResult> {
  const entry = { ...draft };
  if (entry.paymentType === "CARD" && !entry.cardId) {
    entry.cardId = await defaultCardId(userId, entry.cardType ?? "CREDIT", cards);
  }
  const card = cards.find((c) => c.id === entry.cardId) ?? null;

  const picked = await pickCategory(userId, entry.type, entry.description, entry.categoryHint);
  if (!picked) return { ok: false, error: "Você ainda não tem categorias cadastradas" };
  const { category } = picked;
  entry.description = picked.description;

  const { rows } = buildTransactionRows(
    userId,
    {
      amount: entry.amount,
      type: entry.type,
      description: entry.description,
      date: parseDateOnly(entry.date),
      categoryId: category.id,
      paymentType: entry.paymentType,
      cardId: card?.id ?? null,
      cardType: entry.cardType,
      installments: entry.installments,
    },
    card
  );
  const data = rows.map((row) => ({ ...row, source, author, needsReview: true }));

  let createdRef: string;
  if (data.length === 1) {
    createdRef = (await prisma.transaction.create({ data: data[0], select: { id: true } })).id;
  } else {
    await prisma.transaction.createMany({ data });
    createdRef = data[0].installmentGroupId!;
  }
  checkBudgetAlertsLater(userId);

  return {
    ok: true,
    createdRef,
    entry,
    category: { id: category.id, name: category.name },
    card: card ? { id: card.id, name: card.name } : null,
  };
}
