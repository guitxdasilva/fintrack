/**
 * Quick entry: turns a short message such as
 *   "compra no viezzer 22 reais no credito"
 * into a transaction draft.
 *
 * `QuickEntryParser` is the seam for a future AI implementation; today the
 * rule-based `ruleBasedParser` is the only one.
 */
import { addMonthsClamped, dateOnly, isValidDate } from "@/lib/dates";
import { roundMoney } from "@/lib/money";

export type QuickPaymentType = "CASH" | "PIX" | "CARD" | "TRANSFER" | "BANK_SLIP";

export interface QuickEntry {
  amount: number;
  type: "INCOME" | "EXPENSE";
  description: string;
  /** "yyyy-MM-dd" */
  date: string;
  paymentType: QuickPaymentType | null;
  cardType: "CREDIT" | "DEBIT" | null;
  /** Set when the message names one of the user's cards. */
  cardId: string | null;
  installments: number | null;
  /** Category the user named ("categoria mercado" → "mercado"). */
  categoryHint: string | null;
}

export type QuickEntryResult =
  | { ok: true; entry: QuickEntry }
  | { ok: false; error: string };

export interface QuickEntryContext {
  /** Calendar date (12:00 UTC) of "today" for the user. */
  today: Date;
  cards: { id: string; name: string }[];
}

export interface QuickEntryParser {
  parse(text: string, context: QuickEntryContext): Promise<QuickEntryResult>;
}

/** Placeholder for removed characters; never typed by users. */
const GONE = "\u0000";

/**
 * Lowercase and drop accents without changing the string length, so indexes
 * in the normalized text are valid in the original one.
 */
export function foldSameLength(text: string): string {
  let out = "";
  for (const ch of text) {
    const folded = ch.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    out += folded.length === ch.length ? folded : ch;
  }
  return out;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Working copy of the message: matches are cut out as they are understood. */
class Message {
  private folded: string;

  constructor(private readonly original: string) {
    this.folded = foldSameLength(original);
  }

  /** Finds `re` in what is left, removes the match and returns it. */
  take(re: RegExp): RegExpExecArray | null {
    const match = re.exec(this.folded);
    if (!match) return null;
    const start = match.index;
    const end = start + match[0].length;
    this.folded =
      this.folded.slice(0, start) + GONE.repeat(end - start) + this.folded.slice(end);
    return match;
  }

  /** What was not understood, in the user's own spelling. */
  rest(): string {
    let out = "";
    for (let i = 0; i < this.original.length; i++) {
      out += this.folded[i] === GONE ? " " : this.original[i];
    }
    return out;
  }
}

const NUMBER = String.raw`(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+,\d{1,2}|\d+\.\d{1,2}|\d+)`;
const CURRENCY_WORDS = String.raw`(?:reais|real|contos?|pilas?)`;

function parseNumber(raw: string): number {
  if (raw.includes(",")) return Number(raw.replace(/\./g, "").replace(",", "."));
  if (/^\d{1,3}(\.\d{3})+$/.test(raw)) return Number(raw.replace(/\./g, ""));
  return Number(raw);
}

function takeAmount(msg: Message): number | null {
  const patterns = [
    new RegExp(String.raw`r\$\s*${NUMBER}(?:\s*${CURRENCY_WORDS}\b)?`),
    new RegExp(String.raw`(?<![\w/])${NUMBER}\s*${CURRENCY_WORDS}\b`),
    new RegExp(String.raw`(?<![\w/,.])${NUMBER}(?![\w/]|[.,]\d)`),
  ];
  for (const re of patterns) {
    const match = msg.take(re);
    if (match) return parseNumber(match[1]);
  }
  return null;
}

function takeInstallments(msg: Message): number | null {
  const match =
    msg.take(/\b(?:parcelad[oa]\s+)?(?:em\s+)?(\d{1,2})\s*(?:x|vezes)(?![a-z])/) ??
    msg.take(/\bparcelad[oa]\s+em\s+(\d{1,2})\b/);
  if (!match) return null;
  const n = Number(match[1]);
  return n >= 2 && n <= 48 ? n : null;
}

function toDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function takeDate(msg: Message, today: Date): string | null {
  const day = 24 * 60 * 60 * 1000;
  const relative = msg.take(/\b(anteontem|ontem|hoje)\b/);
  if (relative) {
    const back = { hoje: 0, ontem: 1, anteontem: 2 }[relative[1] as "hoje" | "ontem" | "anteontem"];
    return toDateOnly(new Date(today.getTime() - back * day));
  }

  const explicit = msg.take(/\b(?:dia\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?\b/);
  if (!explicit) return null;

  const d = Number(explicit[1]);
  const m = Number(explicit[2]) - 1;
  let y = explicit[3] ? Number(explicit[3]) : today.getUTCFullYear();
  if (y < 100) y += 2000;
  if (!isValidDate(y, m, d)) return null;

  let date = dateOnly(y, m, d);
  // "28/12" sent on 2 January is last year's purchase
  if (!explicit[3] && date.getTime() > today.getTime() + day) {
    date = addMonthsClamped(date, -12);
  }
  return toDateOnly(date);
}

const PREP = String.raw`(?:(?:no|na|em|pelo|pela|via|com|de|do|da)\s+)?`;

const PAYMENT_RULES: {
  re: RegExp;
  paymentType: QuickPaymentType;
  cardType?: "CREDIT" | "DEBIT";
}[] = [
  { re: new RegExp(String.raw`\b${PREP}(?:cartao\s+(?:de\s+)?)?debito\b`), paymentType: "CARD", cardType: "DEBIT" },
  { re: new RegExp(String.raw`\b${PREP}(?:cartao\s+(?:de\s+)?)?credito\b`), paymentType: "CARD", cardType: "CREDIT" },
  { re: new RegExp(String.raw`\b${PREP}cartao\b`), paymentType: "CARD", cardType: "CREDIT" },
  { re: new RegExp(String.raw`\b${PREP}pix\b`), paymentType: "PIX" },
  { re: new RegExp(String.raw`\b${PREP}(?:dinheiro|especie)\b`), paymentType: "CASH" },
  { re: new RegExp(String.raw`\b${PREP}(?:transferencia|ted|doc)\b`), paymentType: "TRANSFER" },
  { re: new RegExp(String.raw`\b${PREP}boleto\b`), paymentType: "BANK_SLIP" },
];

function takePayment(msg: Message): { paymentType: QuickPaymentType; cardType: "CREDIT" | "DEBIT" | null } | null {
  for (const rule of PAYMENT_RULES) {
    if (msg.take(rule.re)) {
      return { paymentType: rule.paymentType, cardType: rule.cardType ?? null };
    }
  }
  return null;
}

function takeCard(msg: Message, cards: QuickEntryContext["cards"]): string | null {
  // Longest names first: "Nubank Ultravioleta" before "Nubank"
  const sorted = [...cards].sort((a, b) => b.name.length - a.name.length);
  for (const card of sorted) {
    const name = foldSameLength(card.name.trim());
    if (name.length < 2) continue;
    const re = new RegExp(String.raw`\b${PREP}${escapeRegExp(name)}(?![\w])`);
    if (msg.take(re)) return card.id;
  }
  return null;
}

/** "para a categoria mercado" → "mercado" (one word, or two joined by de/e). */
function takeCategoryHint(msg: Message): string | null {
  const match = msg.take(
    /\b(?:(?:para|na|em|com)\s+)?(?:a\s+)?categoria\s+([a-zÀ-ɏ]+(?:\s+(?:de|e)\s+[a-zÀ-ɏ]+)?)/
  );
  return match ? match[1] : null;
}

/**
 * Words of a longer, spoken-like message that say what to do rather than
 * what was bought: "cadastrar nova compra ... valor 37,05 ... à vista".
 */
const COMMAND_WORDS =
  /\b(?:cadastr(?:ar|a|e)|lanc(?:ar|a|e)|registr(?:ar|a|e)|anot(?:ar|a|e)|adicion(?:ar|a|e)|inclu(?:ir|i)|nov[oa]|valor|a\s+vista|avista|cartao|compra|gasto)\b/g;

function dropCommandWords(msg: Message): void {
  while (msg.take(new RegExp(COMMAND_WORDS.source))) {
    // removes every occurrence
  }
}

const INCOME_VERBS = /\b(recebi|recebido|recebimento|ganhei|entrada|receita)\b/;
const EXPENSE_VERBS = /\b(compra|comprei|gastei|gasto|paguei|pagamento|despesa)\b/;
const INCOME_HINTS = /\b(salario|freela|freelance|reembolso|rendimento|dividendos?)\b/;

/** Words that only glue the sentence together. */
const FILLER = new Set([
  "no", "na", "nos", "nas", "em", "de", "do", "da", "dos", "das", "com", "pelo", "pela",
  "via", "e", "o", "a", "os", "as", "um", "uma", "por", "pra", "para", "reais", "real", "r$",
]);

export function cleanDescription(raw: string): string {
  const words = raw
    .replace(/[()[\]{}"“”]/g, " ")
    .replace(/[,;:]+(?=\s|$)/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const isFiller = (w: string) => FILLER.has(foldSameLength(w).replace(/[.,;:!?]+$/, ""));
  while (words.length && isFiller(words[0])) words.shift();
  while (words.length && isFiller(words[words.length - 1])) words.pop();
  const text = words.join(" ").replace(/^[\s,.;:-]+|[\s,.;:-]+$/g, "");
  return text.charAt(0).toLocaleUpperCase("pt-BR") + text.slice(1);
}

export function parseQuickEntry(text: string, context: QuickEntryContext): QuickEntryResult {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, error: "Mensagem vazia" };

  const msg = new Message(trimmed);
  const installments = takeInstallments(msg);
  const date = takeDate(msg, context.today) ?? toDateOnly(context.today);
  const amount = takeAmount(msg);
  const payment = takePayment(msg);
  const cardId = takeCard(msg, context.cards);
  const categoryHint = takeCategoryHint(msg);

  let type: "INCOME" | "EXPENSE" = "EXPENSE";
  if (msg.take(INCOME_VERBS)) type = "INCOME";
  else if (!msg.take(EXPENSE_VERBS) && INCOME_HINTS.test(foldSameLength(msg.rest()))) type = "INCOME";
  dropCommandWords(msg);

  if (amount === null || !Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: "Não encontrei o valor" };
  }

  const description = cleanDescription(msg.rest());
  if (!description) return { ok: false, error: "Não encontrei a descrição" };

  let paymentType = payment?.paymentType ?? null;
  let cardType = payment?.cardType ?? null;
  // Naming a card, or splitting in installments, means a card purchase
  if ((cardId || installments) && paymentType === null) {
    paymentType = "CARD";
    cardType = "CREDIT";
  }

  return {
    ok: true,
    entry: {
      amount: roundMoney(amount),
      type,
      description,
      date,
      paymentType,
      cardType: paymentType === "CARD" ? cardType ?? "CREDIT" : null,
      cardId: paymentType === "CARD" ? cardId : null,
      installments:
        type === "EXPENSE" && paymentType === "CARD" && cardType !== "DEBIT" ? installments : null,
      categoryHint,
    },
  };
}

export const ruleBasedParser: QuickEntryParser = {
  parse: async (text, context) => parseQuickEntry(text, context),
};
