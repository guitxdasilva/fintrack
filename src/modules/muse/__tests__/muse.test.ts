import { describe, expect, it } from "vitest";
import { isValidMuseToken } from "../server/auth";
import { findCard, museTransactionSchema, toQuickEntry } from "../domain/entry";

const TOKEN = "x".repeat(40);
const CARDS = [
  { id: "nu", name: "Nubank" },
  { id: "it", name: "Itaú Black" },
];
const TODAY = "2026-12-21";

function parse(body: Record<string, unknown>) {
  return museTransactionSchema.parse({ idempotencyKey: "k1", description: "Mercado", ...body });
}

describe("isValidMuseToken", () => {
  it("accepts the configured bearer token only", () => {
    expect(isValidMuseToken(`Bearer ${TOKEN}`, TOKEN)).toBe(true);
    expect(isValidMuseToken(`bearer ${TOKEN}`, TOKEN)).toBe(true);
    expect(isValidMuseToken(`Bearer ${TOKEN}y`, TOKEN)).toBe(false);
    expect(isValidMuseToken(TOKEN, TOKEN)).toBe(false);
    expect(isValidMuseToken(null, TOKEN)).toBe(false);
  });

  it("is off without a long enough token configured", () => {
    expect(isValidMuseToken("Bearer short", "short")).toBe(false);
    expect(isValidMuseToken(`Bearer ${TOKEN}`, undefined)).toBe(false);
    expect(isValidMuseToken("Bearer ", "")).toBe(false);
  });
});

describe("museTransactionSchema", () => {
  it("accepts amounts in Brazilian format and lowercase enums", () => {
    const input = parse({ amount: "1.234,56", type: "expense", paymentType: "pix" });
    expect(input).toMatchObject({ amount: 1234.56, type: "EXPENSE", paymentType: "PIX" });
    expect(parse({ amount: 50 }).type).toBe("EXPENSE");
  });

  it("rejects missing key, non-positive amounts and bad dates", () => {
    expect(museTransactionSchema.safeParse({ description: "x", amount: 10 }).success).toBe(false);
    expect(museTransactionSchema.safeParse({ idempotencyKey: "k", description: "x", amount: 0 }).success).toBe(false);
    expect(
      museTransactionSchema.safeParse({ idempotencyKey: "k", description: "x", amount: 5, date: "21/12/2026" }).success
    ).toBe(false);
  });
});

describe("findCard", () => {
  it("matches ignoring case and accents, then partially", () => {
    expect(findCard(CARDS, "nubank")?.id).toBe("nu");
    expect(findCard(CARDS, "itau")?.id).toBe("it");
    expect(findCard(CARDS, "inter")).toBeNull();
  });
});

describe("toQuickEntry", () => {
  it("defaults to today and no payment method", () => {
    const result = toQuickEntry(parse({ amount: 50, category: "Mercado" }), CARDS, TODAY);
    expect(result).toEqual({
      ok: true,
      entry: {
        amount: 50,
        type: "EXPENSE",
        description: "Mercado",
        date: TODAY,
        paymentType: null,
        cardType: null,
        cardId: null,
        installments: null,
        categoryHint: "Mercado",
      },
    });
  });

  it("naming a card makes it a credit card purchase, with installments", () => {
    const result = toQuickEntry(parse({ amount: 3000, card: "nubank", installments: 10 }), CARDS, TODAY);
    expect(result).toMatchObject({
      ok: true,
      entry: { paymentType: "CARD", cardType: "CREDIT", cardId: "nu", installments: 10 },
    });
  });

  it("ignores installments outside credit purchases", () => {
    const debit = toQuickEntry(parse({ amount: 90, card: "nubank", cardType: "debit", installments: 3 }), CARDS, TODAY);
    const pix = toQuickEntry(parse({ amount: 90, paymentType: "PIX", installments: 3 }), CARDS, TODAY);
    expect(debit.ok && debit.entry.installments).toBeNull();
    expect(pix.ok && pix.entry.installments).toBeNull();
  });

  it("explains an unknown card", () => {
    expect(toQuickEntry(parse({ amount: 10, card: "Inter" }), CARDS, TODAY)).toEqual({
      ok: false,
      error: 'Cartão "Inter" não encontrado. Cartões: Nubank, Itaú Black',
    });
  });
});
