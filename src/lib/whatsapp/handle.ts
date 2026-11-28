import { prisma } from "../prisma";
import { parseDateOnly } from "../dates";
import { matchCategory } from "../import/category-matcher";
import { takeCategoryName } from "../quick-entry/category";
import { ruleBasedParser, type QuickEntryParser } from "../quick-entry/parse";
import { buildTransactionRows } from "../transactions/build";
import type { Category } from "@/types";
import { markAsRead, sendText } from "./client";
import { HELP_TEXT, savedReply, unparsedReply } from "./messages";
import { phoneKey } from "./phone";
import type { IncomingText } from "./webhook";

export type HandleOutcome =
  | "unknown-sender"
  | "duplicate"
  | "saved"
  | "unparsed"
  | "undone"
  | "nothing-to-undo"
  | "help";

const TIME_ZONE = "America/Sao_Paulo";
const UNDO_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Today's calendar date in Brazil (the server runs in UTC). */
export function todayInBrazil(now = new Date()): Date {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);
  return parseDateOnly(ymd);
}

function fold(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
}

function isUniqueViolation(error: unknown): boolean {
  return (error as { code?: string })?.code === "P2002";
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
 * "categoria X" (by name, or the one its keywords point to); a category name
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

async function undoLast(userId: string): Promise<HandleOutcome> {
  const last = await prisma.whatsappMessage.findFirst({
    where: {
      userId,
      status: "SAVED",
      createdRef: { not: null },
      createdAt: { gte: new Date(Date.now() - UNDO_WINDOW_MS) },
    },
    orderBy: { createdAt: "desc" },
  });
  if (!last?.createdRef) return "nothing-to-undo";

  const ref = last.createdRef;
  await prisma.$transaction([
    prisma.transaction.deleteMany({
      where: { userId, source: "WHATSAPP", OR: [{ id: ref }, { installmentGroupId: ref }] },
    }),
    prisma.whatsappMessage.update({ where: { id: last.id }, data: { status: "UNDONE" } }),
  ]);
  return "undone";
}

/**
 * Handles one text message from the webhook. Messages from numbers that are
 * not linked to an account are ignored without a reply. "desfazer" undoes the
 * account's last entry, whichever of its numbers sent it.
 */
export async function handleIncomingText(
  message: IncomingText,
  parser: QuickEntryParser = ruleBasedParser
): Promise<HandleOutcome> {
  const phone = await prisma.whatsappPhone.findUnique({
    where: { key: phoneKey(message.from) },
    select: { id: true, userId: true },
  });
  if (!phone) return "unknown-sender";
  const userId = phone.userId;

  // Meta retries deliveries: the unique message id makes this idempotent
  let record;
  try {
    record = await prisma.whatsappMessage.create({
      data: { waMessageId: message.id, text: message.text, status: "PROCESSING", userId, phoneId: phone.id },
    });
  } catch (error) {
    if (isUniqueViolation(error)) return "duplicate";
    throw error;
  }

  const reply = (text: string) => sendText(message.from, text);
  const command = fold(message.text);

  if (["desfazer", "apagar", "cancelar"].includes(command)) {
    const outcome = await undoLast(userId);
    await prisma.whatsappMessage.update({ where: { id: record.id }, data: { status: "COMMAND" } });
    await reply(outcome === "undone" ? "🗑️ Último lançamento apagado." : "Não há lançamento recente para desfazer.");
    return outcome;
  }

  if (["ajuda", "help", "oi", "ola", "menu"].includes(command)) {
    await prisma.whatsappMessage.update({ where: { id: record.id }, data: { status: "COMMAND" } });
    await reply(HELP_TEXT);
    return "help";
  }

  const cards = await prisma.card.findMany({
    where: { userId },
    select: { id: true, name: true, closingDayType: true, closingDayValue: true },
  });

  const markUnparsed = async (error: string): Promise<HandleOutcome> => {
    await prisma.whatsappMessage.update({ where: { id: record.id }, data: { status: "UNPARSED" } });
    await reply(unparsedReply(error));
    return "unparsed";
  };

  const result = await parser.parse(message.text, { today: todayInBrazil(), cards });
  if (!result.ok) return markUnparsed(result.error);

  const entry = { ...result.entry };
  if (entry.paymentType === "CARD" && !entry.cardId) {
    entry.cardId = await defaultCardId(userId, entry.cardType ?? "CREDIT", cards);
  }
  const card = cards.find((c) => c.id === entry.cardId) ?? null;

  const picked = await pickCategory(userId, entry.type, entry.description, entry.categoryHint);
  if (!picked) return markUnparsed("Você ainda não tem categorias cadastradas");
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
  const data = rows.map((row) => ({ ...row, source: "WHATSAPP", needsReview: true }));

  let createdRef: string;
  if (data.length === 1) {
    createdRef = (await prisma.transaction.create({ data: data[0], select: { id: true } })).id;
  } else {
    await prisma.transaction.createMany({ data });
    createdRef = data[0].installmentGroupId!;
  }

  await prisma.whatsappMessage.update({
    where: { id: record.id },
    data: { status: "SAVED", createdRef },
  });

  await Promise.all([
    reply(savedReply(entry, card?.name ?? null, category.name)),
    markAsRead(message.id),
  ]);
  return "saved";
}
