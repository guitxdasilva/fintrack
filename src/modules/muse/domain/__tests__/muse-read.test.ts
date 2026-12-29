import { describe, expect, it } from "vitest";
import { dateOnly, formatDateOnlyUTC } from "@/lib/dates";
import { matchRule, normalizePattern } from "@/modules/quick-entry/domain/rules";
import { defaultScope, museEditSchema } from "../edit";
import { findByName, parsePeriod } from "../period";
import { collapseInstallments, presentRow, totals, type MuseRow } from "../present";

const TODAY = dateOnly(2026, 11, 24); // Thu 24/12/2026

function row(overrides: Partial<MuseRow> = {}): MuseRow {
  return {
    id: "t1",
    amount: 100,
    type: "EXPENSE",
    description: "Item",
    date: dateOnly(2026, 11, 10),
    purchaseDate: null,
    paid: false,
    isFixed: false,
    isRefund: false,
    installmentGroupId: null,
    installments: null,
    currentInstallment: null,
    paymentType: "PIX",
    cardType: null,
    needsReview: false,
    author: null,
    source: null,
    category: { name: "Mercado" },
    card: null,
    ...overrides,
  };
}

describe("category rules", () => {
  it("normalizes patterns", () => {
    expect(normalizePattern("  Bourbon  Shopping! ")).toBe("bourbon shopping");
    expect(normalizePattern("Açaí")).toBe("acai");
  });

  it("matches whole words, the longest pattern winning", () => {
    const rules = [
      { pattern: "posto", categoryId: "transporte" },
      { pattern: "posto shell", categoryId: "carro" },
      { pattern: "bourbon", categoryId: "mercado" },
    ];
    expect(matchRule("Bourbon Ipiranga", rules)?.categoryId).toBe("mercado");
    expect(matchRule("Posto Shell da esquina", rules)?.categoryId).toBe("carro");
    expect(matchRule("posto", rules)?.categoryId).toBe("transporte");
    expect(matchRule("Bourbonzinho", rules)).toBeNull();
  });
});

describe("parsePeriod", () => {
  const parse = (q: string) => parsePeriod(new URLSearchParams(q), TODAY);
  const range = (p: ReturnType<typeof parse>) =>
    "error" in p ? p.error : [p.kind, formatDateOnlyUTC(p.start), formatDateOnlyUTC(p.end)];

  it("defaults to the current month and reads 1-based months", () => {
    expect(range(parse(""))).toEqual(["month", "2026-12-01", "2026-12-31"]);
    expect(range(parse("month=2027-02"))).toEqual(["month", "2027-02-01", "2027-02-28"]);
  });

  it("reads the week Monday to Sunday", () => {
    expect(range(parse("period=week"))).toEqual(["range", "2026-12-21", "2026-12-27"]);
    expect(range(parse("period=week&date=2027-01-03"))).toEqual(["range", "2026-12-28", "2027-01-03"]);
  });

  it("reads explicit ranges and rejects bad input", () => {
    expect(range(parse("from=2026-12-01&to=2026-12-15"))).toEqual(["range", "2026-12-01", "2026-12-15"]);
    expect(range(parse("month=2026-13"))).toBe("month deve estar no formato AAAA-MM");
    expect(range(parse("from=2026-12-15&to=2026-12-01"))).toBe("from deve ser antes de to");
    expect(range(parse("from=2026-12-15"))).toBe("from e to devem estar no formato AAAA-MM-DD");
  });

  it("ends a range at the last millisecond of the day", () => {
    const p = parse("from=2026-12-01&to=2026-12-15");
    expect(!("error" in p) && p.end.toISOString()).toBe("2026-12-15T23:59:59.999Z");
  });
});

describe("findByName", () => {
  it("matches ignoring accents, then by prefix", () => {
    const items = [{ name: "Alimentação" }, { name: "Mercado" }];
    expect(findByName(items, "alimentacao")?.name).toBe("Alimentação");
    expect(findByName(items, "merc")?.name).toBe("Mercado");
    expect(findByName(items, "lazer")).toBeNull();
  });
});

describe("collapseInstallments", () => {
  it("keeps one row per purchase with its total", () => {
    const parcel = (n: number, amount: number) =>
      row({
        id: `p${n}`,
        amount,
        description: `TV (${n}/3)`,
        installmentGroupId: "g",
        installments: 3,
        currentInstallment: n,
      });
    const rows = collapseInstallments([parcel(1, 333.33), parcel(2, 333.33), parcel(3, 333.34), row()]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ description: "TV", amount: 1000 });
    expect(presentRow(rows[0]).installment).toBe("3x");
  });

  it("estimates the total when only part of the series is loaded", () => {
    const rows = collapseInstallments([
      row({ installmentGroupId: "g", installments: 10, currentInstallment: 4, amount: 50 }),
    ]);
    expect(rows[0].amount).toBe(500);
  });

  it("leaves fixed series alone", () => {
    const fixed = row({ isFixed: true, installmentGroupId: "f", installments: 12, currentInstallment: 1 });
    expect(collapseInstallments([fixed])[0]).toBe(fixed);
  });
});

describe("totals", () => {
  it("nets refunds and groups by category, person and payment", () => {
    const result = totals([
      row({ amount: 200, author: "Gui" }),
      row({ amount: 100, author: "Thaísy", category: { name: "Lazer" }, card: { name: "Nubank" }, paymentType: "CARD" }),
      row({ amount: 50, type: "INCOME", isRefund: true, author: "Gui" }),
      row({ amount: 5000, type: "INCOME", category: { name: "Salário" } }),
    ]);
    expect(result).toMatchObject({ income: 5000, expense: 250, net: 4750, count: 3 });
    expect(result.expenseByCategory).toEqual([
      { name: "Mercado", amount: 150 },
      { name: "Lazer", amount: 100 },
    ]);
    expect(result.expenseByAuthor).toEqual([
      { name: "Gui", amount: 150 },
      { name: "Thaísy", amount: 100 },
    ]);
    expect(result.expenseByPayment).toEqual([
      { name: "PIX", amount: 150 },
      { name: "Nubank", amount: 100 },
    ]);
  });
});

describe("edits", () => {
  it("needs something to change", () => {
    expect(museEditSchema.safeParse({}).success).toBe(false);
    expect(museEditSchema.safeParse({ rule: "bourbon" }).success).toBe(false);
    expect(museEditSchema.parse({ category: "Mercado", amount: "12,50" })).toMatchObject({ amount: 12.5 });
  });

  it("changes a whole installment purchase by default, but one row for date/amount/paid", () => {
    const purchase = { installmentGroupId: "g", isFixed: false };
    expect(defaultScope(purchase, {})).toBe("all");
    expect(defaultScope(purchase, { amount: 10 })).toBe("this");
    expect(defaultScope({ installmentGroupId: "f", isFixed: true }, {})).toBe("this");
    expect(defaultScope({ installmentGroupId: null, isFixed: false }, {})).toBe("this");
  });
});
