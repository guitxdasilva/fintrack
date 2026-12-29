import { z } from "zod";
import { isDateOnlyString } from "@/lib/dates";
import { roundMoney } from "@/lib/money";
import type { QuickEntry } from "@/modules/quick-entry/domain/parse";
import { fold } from "@/modules/quick-entry/domain/fold";

/** "1.234,56", "1234,56", "1234.56" or a number → 1234.56 */
const money = z.preprocess((value) => {
  if (typeof value !== "string") return value;
  const text = value.replace(/[R$\s]/g, "");
  return Number(text.includes(",") ? text.replace(/\./g, "").replace(",", ".") : text);
}, z.number({ error: "amount deve ser um número" }).positive("amount deve ser maior que zero").max(10_000_000));

const upper = (value: unknown) => (typeof value === "string" ? value.trim().toUpperCase() : value);

export const museTransactionSchema = z.object({
  idempotencyKey: z.string().trim().min(1, "idempotencyKey é obrigatório").max(200),
  amount: money,
  type: z.preprocess(upper, z.enum(["EXPENSE", "INCOME"])).default("EXPENSE"),
  description: z.string().trim().min(1, "description é obrigatório").max(200),
  date: z
    .string()
    .refine(isDateOnlyString, "date deve estar no formato AAAA-MM-DD")
    .optional(),
  category: z.string().trim().max(100).optional(),
  paymentType: z.preprocess(upper, z.enum(["CASH", "PIX", "CARD", "TRANSFER", "BANK_SLIP"])).optional(),
  card: z.string().trim().max(100).optional(),
  cardType: z.preprocess(upper, z.enum(["CREDIT", "DEBIT"])).optional(),
  installments: z.number().int().min(1).max(48).optional(),
});

export type MuseTransactionInput = z.infer<typeof museTransactionSchema>;

/** Finds a card by name: exact (ignoring case and accents), then partial. */
export function findCard<T extends { name: string }>(cards: T[], name: string): T | null {
  const wanted = fold(name);
  return (
    cards.find((c) => fold(c.name) === wanted) ??
    cards.find((c) => fold(c.name).includes(wanted) || wanted.includes(fold(c.name))) ??
    null
  );
}

/** The request as a quick entry, or why it cannot be saved. */
export function toQuickEntry(
  input: MuseTransactionInput,
  cards: { id: string; name: string }[],
  today: string
): { ok: true; entry: QuickEntry } | { ok: false; error: string } {
  const card = input.card ? findCard(cards, input.card) : null;
  if (input.card && !card) {
    const names = cards.map((c) => c.name).join(", ");
    return {
      ok: false,
      error: names ? `Cartão "${input.card}" não encontrado. Cartões: ${names}` : "Nenhum cartão cadastrado",
    };
  }

  const paymentType = input.paymentType ?? (card || input.cardType ? "CARD" : null);
  const isCard = paymentType === "CARD";
  const cardType = isCard ? (input.cardType ?? "CREDIT") : null;
  // Like the WhatsApp parser: only credit purchases are split in installments
  const installments =
    input.type === "EXPENSE" && cardType === "CREDIT" && (input.installments ?? 1) >= 2 ? input.installments! : null;

  return {
    ok: true,
    entry: {
      amount: roundMoney(input.amount),
      type: input.type,
      description: input.description,
      date: input.date ?? today,
      paymentType,
      cardType,
      cardId: isCard ? (card?.id ?? null) : null,
      installments,
      categoryHint: input.category || null,
    },
  };
}
