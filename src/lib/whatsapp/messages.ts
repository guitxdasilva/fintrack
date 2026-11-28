import { roundMoney } from "../money";
import type { QuickEntry } from "../quick-entry/parse";
import { formatCurrency } from "../utils";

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

export function paymentLabel(entry: Pick<QuickEntry, "paymentType" | "cardType">, cardName: string | null): string | null {
  if (entry.paymentType === "CARD") {
    const kind = entry.cardType === "DEBIT" ? "Débito" : "Crédito";
    return cardName ? `${kind} ${cardName}` : kind;
  }
  return entry.paymentType ? PAYMENT_LABELS[entry.paymentType] : null;
}

/** Confirmation sent back after saving. */
export function savedReply(entry: QuickEntry, cardName: string | null, categoryName: string): string {
  const value =
    entry.installments
      ? `${entry.installments}x de ${formatCurrency(roundMoney(entry.amount / entry.installments))}`
      : formatCurrency(entry.amount);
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
