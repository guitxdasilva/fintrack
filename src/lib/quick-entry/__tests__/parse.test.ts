import { describe, expect, it } from "vitest";
import { dateOnly } from "../../dates";
import { parseQuickEntry, type QuickEntry } from "../parse";

const today = dateOnly(2026, 10, 27); // 27/11/2026
const cards = [
  { id: "nu", name: "Nubank" },
  { id: "nu-uv", name: "Nubank Ultravioleta" },
  { id: "san", name: "Santander" },
];

function parse(text: string): QuickEntry {
  const result = parseQuickEntry(text, { today, cards });
  if (!result.ok) throw new Error(`"${text}" failed: ${result.error}`);
  return result.entry;
}

describe("parseQuickEntry", () => {
  it("reads the example message", () => {
    expect(parse("compra no viezzer 22 reais no credito")).toEqual({
      amount: 22,
      type: "EXPENSE",
      description: "Viezzer",
      date: "2026-11-27",
      paymentType: "CARD",
      cardType: "CREDIT",
      cardId: null,
      installments: null,
      categoryHint: null,
    });
  });

  it("reads a longer, spoken-like message", () => {
    const text =
      "Cadastrar nova compra para o cartão santander (crédito a vista)\nValor 37,05 no viezzer, para a categoria mercado, em 24/11";
    expect(parse(text)).toEqual({
      amount: 37.05,
      type: "EXPENSE",
      description: "Viezzer",
      date: "2026-11-24",
      paymentType: "CARD",
      cardType: "CREDIT",
      cardId: "san",
      installments: null,
      categoryHint: "mercado",
    });
  });

  it("reads the category the user names", () => {
    expect(parse("ifood 45 pix categoria lazer")).toMatchObject({ description: "Ifood", categoryHint: "lazer" });
    expect(parse("farmacia 30, na categoria saúde")).toMatchObject({ description: "Farmacia", categoryHint: "saude" }) // folded, compared folded;
    expect(parse("lancar gasto de 12 na padaria").description).toBe("Padaria");
    expect(parse("viezzer 22 reais credito nubank thaisy mercado hoje")).toMatchObject({
      amount: 22,
      cardId: "nu",
      description: "Viezzer thaisy mercado",
    });
  });

  it.each([
    ["viezzer 22,50 debito", 22.5, "Viezzer"],
    ["R$ 1.234,56 aluguel", 1234.56, "Aluguel"],
    ["R$22 padaria", 22, "Padaria"],
    ["mercado 1.500", 1500, "Mercado"],
    ["gasolina 200.5", 200.5, "Gasolina"],
    ["gastei 35 no ifood", 35, "Ifood"],
    ["Farmácia São João 48,90 pix", 48.9, "Farmácia São João"],
  ])("%s → %d / %s", (text, amount, description) => {
    const entry = parse(text);
    expect(entry.amount).toBe(amount);
    expect(entry.description).toBe(description);
  });

  it.each([
    ["uber 18 pix", "PIX", null],
    ["almoço 30 dinheiro", "CASH", null],
    ["aluguel 1800 transferência", "TRANSFER", null],
    ["luz 210 boleto", "BANK_SLIP", null],
    ["padaria 12 no débito", "CARD", "DEBIT"],
    ["padaria 12 cartão de crédito", "CARD", "CREDIT"],
    ["padaria 12 no cartão", "CARD", "CREDIT"],
    ["padaria 12", null, null],
  ])("%s → %s/%s", (text, paymentType, cardType) => {
    const entry = parse(text);
    expect(entry.paymentType).toBe(paymentType);
    expect(entry.cardType).toBe(cardType);
    expect(entry.description).toBe(text.split(" ")[0].replace(/^\w/, (c) => c.toUpperCase()));
  });

  it("finds the card by name, preferring the longest match", () => {
    expect(parse("cinema 60 no nubank")).toMatchObject({ cardId: "nu", paymentType: "CARD", cardType: "CREDIT", description: "Cinema" });
    expect(parse("cinema 60 nubank ultravioleta")).toMatchObject({ cardId: "nu-uv", description: "Cinema" });
    expect(parse("cinema 60 debito santander")).toMatchObject({ cardId: "san", cardType: "DEBIT" });
  });

  it("reads installments for credit purchases only", () => {
    expect(parse("tv 3000 em 10x no santander")).toMatchObject({ amount: 3000, installments: 10, cardId: "san", description: "Tv" });
    expect(parse("geladeira 4500 12 vezes")).toMatchObject({ installments: 12, paymentType: "CARD", cardType: "CREDIT" });
    expect(parse("geladeira 4500 parcelado em 5")).toMatchObject({ installments: 5 });
    expect(parse("tv 3000 3x debito").installments).toBeNull();
    expect(parse("tv 3000 1x").installments).toBeNull();
  });

  it("reads relative and explicit dates", () => {
    expect(parse("ontem padaria 12").date).toBe("2026-11-26");
    expect(parse("padaria 12 anteontem").date).toBe("2026-11-25");
    expect(parse("padaria 12 hoje").date).toBe("2026-11-27");
    expect(parse("15/11 farmacia 40").date).toBe("2026-11-15");
    expect(parse("dia 3/10 farmacia 40")).toMatchObject({ date: "2026-10-03", amount: 40, description: "Farmacia" });
    expect(parse("farmacia 40 05/01/2025").date).toBe("2025-01-05");
    // a day still ahead this year is last year's
    expect(parse("ceia 300 24/12").date).toBe("2025-12-24");
  });

  it("detects income", () => {
    expect(parse("recebi 1500 do cliente")).toMatchObject({ type: "INCOME", description: "Cliente", amount: 1500 });
    expect(parse("salario 5000")).toMatchObject({ type: "INCOME", description: "Salario" });
    expect(parse("paguei salario da diarista 200")).toMatchObject({ type: "EXPENSE", description: "Salario da diarista" });
    // installments never apply to income
    expect(parse("recebi 900 do freela em 3x")).toMatchObject({ type: "INCOME", installments: null });
  });

  it("keeps numbers that are part of the name", () => {
    expect(parse("uber 99 corrida 18 pix")).toMatchObject({ amount: 99 }); // first number wins
    expect(parse("r$ 18 99 taxi")).toMatchObject({ amount: 18, description: "99 taxi" });
  });

  it("fails without amount or description", () => {
    expect(parseQuickEntry("compra no mercado", { today, cards })).toEqual({ ok: false, error: "Não encontrei o valor" });
    expect(parseQuickEntry("22 reais no credito", { today, cards })).toEqual({ ok: false, error: "Não encontrei a descrição" });
    expect(parseQuickEntry("   ", { today, cards })).toEqual({ ok: false, error: "Mensagem vazia" });
    expect(parseQuickEntry("mercado 0", { today, cards }).ok).toBe(false);
  });
});
