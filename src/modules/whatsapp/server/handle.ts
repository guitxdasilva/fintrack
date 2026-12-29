import { prisma } from "@/lib/prisma";
import { todayInBrazil } from "@/lib/dates";
import { ruleBasedParser, type QuickEntryParser } from "@/modules/quick-entry/domain/parse";
import { fold, saveQuickEntry, userCards } from "@/modules/quick-entry/server/save";
import { sendPush, type PushMessage } from "@/modules/notifications/server/send";
import { roundMoney } from "@/lib/money";
import { stripInstallmentSuffix } from "@/modules/transactions/domain/series";
import { markAsRead, sendText } from "./client";
import {
  HELP_PUSH,
  HELP_TEXT,
  savedPush,
  savedReply,
  undonePush,
  unparsedPush,
  unparsedReply,
} from "../domain/messages";
import { phoneKey } from "../domain/phone";
import type { IncomingText } from "../domain/webhook";

export type HandleOutcome =
  | "unknown-sender"
  | "duplicate"
  | "saved"
  | "unparsed"
  | "undone"
  | "nothing-to-undo"
  | "help";

const UNDO_WINDOW_MS = 24 * 60 * 60 * 1000;

function isUniqueViolation(error: unknown): boolean {
  return (error as { code?: string })?.code === "P2002";
}

async function undoLast(
  userId: string
): Promise<{ outcome: HandleOutcome; undone: { description: string; amount: number } | null }> {
  const last = await prisma.whatsappMessage.findFirst({
    where: {
      userId,
      status: "SAVED",
      createdRef: { not: null },
      createdAt: { gte: new Date(Date.now() - UNDO_WINDOW_MS) },
    },
    orderBy: { createdAt: "desc" },
  });
  if (!last?.createdRef) return { outcome: "nothing-to-undo", undone: null };

  const ref = last.createdRef;
  const where = { userId, source: "WHATSAPP", OR: [{ id: ref }, { installmentGroupId: ref }] };
  const rows = await prisma.transaction.findMany({
    where,
    select: { description: true, amount: true },
    orderBy: { currentInstallment: "asc" },
  });
  await prisma.$transaction([
    prisma.transaction.deleteMany({ where }),
    prisma.whatsappMessage.update({ where: { id: last.id }, data: { status: "UNDONE" } }),
  ]);
  const undone = rows.length
    ? { description: stripInstallmentSuffix(rows[0].description), amount: roundMoney(rows.reduce((sum, r) => sum + r.amount, 0)) }
    : null;
  return { outcome: "undone", undone };
}

/**
 * Handles one text message from the webhook. Messages from numbers that are
 * not linked to an account are ignored without a reply. "desfazer" undoes the
 * account's last entry, whichever of its numbers sent it. Answers go to the
 * sender on WhatsApp and as a push on the devices linked to their number.
 */
export async function handleIncomingText(
  message: IncomingText,
  parser: QuickEntryParser = ruleBasedParser
): Promise<HandleOutcome> {
  const phone = await prisma.whatsappPhone.findUnique({
    where: { key: phoneKey(message.from) },
    select: { id: true, userId: true, label: true },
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

  // Answer on WhatsApp (Meta may refuse some countries) and on the sender's
  // devices through the app
  const reply = (text: string, push: PushMessage) =>
    Promise.all([
      sendText(message.from, text),
      sendPush(userId, push, { kind: "whatsapp", whatsappPhoneId: phone.id }),
    ]);
  const command = fold(message.text);

  if (["desfazer", "apagar", "cancelar"].includes(command)) {
    const { outcome, undone } = await undoLast(userId);
    await prisma.whatsappMessage.update({ where: { id: record.id }, data: { status: "COMMAND" } });
    await reply(
      undone ? "🗑️ Último lançamento apagado." : "Não há lançamento recente para desfazer.",
      undonePush(undone)
    );
    return outcome;
  }

  if (["ajuda", "help", "oi", "ola", "menu"].includes(command)) {
    await prisma.whatsappMessage.update({ where: { id: record.id }, data: { status: "COMMAND" } });
    await reply(HELP_TEXT, HELP_PUSH);
    return "help";
  }

  const cards = await userCards(userId);

  const markUnparsed = async (error: string): Promise<HandleOutcome> => {
    await prisma.whatsappMessage.update({ where: { id: record.id }, data: { status: "UNPARSED" } });
    await reply(unparsedReply(error), unparsedPush(message.text, error));
    return "unparsed";
  };

  const result = await parser.parse(message.text, { today: todayInBrazil(), cards });
  if (!result.ok) return markUnparsed(result.error);

  const saved = await saveQuickEntry(userId, result.entry, cards, "WHATSAPP", phone.label);
  if (!saved.ok) return markUnparsed(saved.error);
  const { entry, card, category } = saved;

  await prisma.whatsappMessage.update({
    where: { id: record.id },
    data: { status: "SAVED", createdRef: saved.createdRef },
  });

  await Promise.all([
    reply(
      savedReply(entry, card?.name ?? null, category.name),
      savedPush(entry, card?.name ?? null, category.name)
    ),
    markAsRead(message.id),
  ]);
  return "saved";
}
