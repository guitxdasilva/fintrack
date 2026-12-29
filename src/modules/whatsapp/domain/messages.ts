import { roundMoney } from "@/lib/money";
import type { QuickEntry } from "@/modules/quick-entry/domain/parse";
import { formatCurrency } from "@/lib/utils";
import type { PushMessage } from "@/modules/notifications/server/send";

const PAYMENT_LABELS: Record<string, string> = {
  CASH: "Dinheiro",
  PIX: "Pix",
  TRANSFER: "Transferência",
  BANK_SLIP: "Boleto",
};

/** "27/11" from "2026-11-27" */
function shortDate(date: string): string {
  const [, m, d] = date.split("-");
  return `${d}/${m}`;
}

function paymentLabel(entry: Pick<QuickEntry, "paymentType" | "cardType">, cardName: string | null): string | null {
  if (entry.paymentType === "CARD") {
    const kind = entry.cardType === "DEBIT" ? "Débito" : "Crédito";
    return cardName ? `${kind} ${cardName}` : kind;
  }
  return entry.paymentType ? PAYMENT_LABELS[entry.paymentType] : null;
}

function valueLabel(entry: QuickEntry): string {
  return entry.installments
    ? `${entry.installments}x de ${formatCurrency(roundMoney(entry.amount / entry.installments))}`
    : formatCurrency(entry.amount);
}

/** Confirmation sent back after saving. */
export function savedReply(entry: QuickEntry, cardName: string | null, categoryName: string): string {
  const value = valueLabel(entry);
  const parts = [
    entry.description,
    value,
    paymentLabel(entry, cardName),
    categoryName,
    shortDate(entry.date),
  ].filter(Boolean);
  const icon = entry.type === "INCOME" ? "💰" : "✅";
  return `${icon} ${parts.join(" · ")}\n\nSalvo para revisão no app. Responda *desfazer* para apagar.`;
}

export const HELP_TEXT = [
  "Me mande o lançamento numa frase, por exemplo:",
  "• _viezzer 22 no crédito_",
  "• _uber 18 pix_",
  "• _tv 3000 em 10x no nubank_",
  "• _ontem padaria 12 débito_",
  "• _recebi 1500 freela_",
  "",
  "*desfazer* apaga o último lançamento.",
].join("\n");

export function unparsedReply(error: string): string {
  return `🤔 ${error}. Guardei a mensagem para você completar no app.\n\n${HELP_TEXT}`;
}

/*
 * Push versions of the replies: Meta does not deliver WhatsApp replies to
 * every country, so the sender's phone is told through the app instead.
 */

const REVIEW_URL = "/transactions";

export function savedPush(entry: QuickEntry, cardName: string | null, categoryName: string): PushMessage {
  const details = [valueLabel(entry), paymentLabel(entry, cardName), categoryName, shortDate(entry.date)]
    .filter(Boolean)
    .join(" · ");
  return {
    title: `${entry.type === "INCOME" ? "💰" : "✅"} Lançado: ${entry.description}`,
    body: `${details}. Toque para revisar.`,
    url: REVIEW_URL,
    tag: "whatsapp-entry",
  };
}

/** Muse entry, sent to every device of the account: says who entered it. */
export function museSavedPush(
  entry: QuickEntry,
  cardName: string | null,
  categoryName: string,
  author: string | null,
  ref: string
): PushMessage {
  const saved = savedPush(entry, cardName, categoryName);
  const verb = entry.type === "INCOME" ? "💰" : "✅";
  return {
    ...saved,
    title: `${verb} ${author ? `${author} lançou` : "Lançado pelo Muse"}: ${entry.description}`,
    tag: `muse-${ref}`,
  };
}

export function unparsedPush(text: string, error: string): PushMessage {
  const quoted = text.length > 60 ? `${text.slice(0, 57)}...` : text;
  return {
    title: "🤔 Não entendi a mensagem",
    body: `"${quoted}": ${error.toLowerCase()}. Toque para completar no app.`,
    url: REVIEW_URL,
    tag: "whatsapp-entry",
  };
}

export function undonePush(undone: { description: string; amount: number } | null): PushMessage {
  return undone
    ? {
        title: "🗑️ Lançamento apagado",
        body: `${undone.description} · ${formatCurrency(undone.amount)} foi desfeito.`,
        url: REVIEW_URL,
        tag: "whatsapp-entry",
      }
    : {
        title: "Nada para desfazer",
        body: "Não há lançamento do WhatsApp nas últimas 24 horas.",
        url: REVIEW_URL,
        tag: "whatsapp-entry",
      };
}

export const HELP_PUSH: PushMessage = {
  title: "💬 Como lançar pelo WhatsApp",
  body: "Ex.: viezzer 22 crédito nubank · uber 18 pix · tv 3000 em 10x · recebi 1500 freela. \"desfazer\" apaga o último.",
  url: "/settings#whatsapp",
  tag: "whatsapp-help",
};
