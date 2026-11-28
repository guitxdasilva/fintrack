import { describe, expect, it } from "vitest";
import { dateOnly } from "../../dates";
import { buildTransactionRows } from "../build";

const base = {
  amount: 100,
  type: "EXPENSE" as const,
  description: "Mercado",
  date: dateOnly(2026, 10, 20), // 20/11
  categoryId: "cat",
};
const card = { closingDayType: "FIXED", closingDayValue: 25 };
const ids = () => "group-1";

describe("buildTransactionRows", () => {
  it("builds a single row on the purchase day when not on credit", () => {
    const { kind, rows } = buildTransactionRows("u", { ...base, paymentType: "PIX" }, null, ids);
    expect(kind).toBe("single");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ date: dateOnly(2026, 10, 20), purchaseDate: null, paymentType: "PIX", cardId: null });
  });

  it("bills a credit purchase on day 1 of the invoice month and keeps the purchase date", () => {
    const { rows } = buildTransactionRows(
      "u",
      { ...base, paymentType: "CARD", cardId: "c", cardType: "CREDIT" },
      card,
      ids
    );
    expect(rows[0]).toMatchObject({ date: dateOnly(2026, 11, 1), purchaseDate: dateOnly(2026, 10, 20), cardId: "c" });
  });

  it("splits installments with exact cents and one group id", () => {
    const { kind, rows } = buildTransactionRows(
      "u",
      { ...base, amount: 100, installments: 3, paymentType: "CARD", cardId: "c", cardType: "CREDIT" },
      card,
      ids
    );
    expect(kind).toBe("installments");
    expect(rows.map((r) => r.amount)).toEqual([33.33, 33.33, 33.34]);
    expect(rows.map((r) => r.description)).toEqual(["Mercado (1/3)", "Mercado (2/3)", "Mercado (3/3)"]);
    expect(rows.map((r) => r.date)).toEqual([dateOnly(2026, 11, 1), dateOnly(2027, 0, 1), dateOnly(2027, 1, 1)]);
    expect(new Set(rows.map((r) => r.installmentGroupId))).toEqual(new Set(["group-1"]));
  });

  it("builds a fixed series without card", () => {
    const { kind, rows } = buildTransactionRows("u", { ...base, isFixed: true, fixedMonths: 3, cardId: "c" }, null, ids);
    expect(kind).toBe("fixed");
    expect(rows).toHaveLength(3);
    expect(rows.every((r) => r.isFixed && r.cardId === null)).toBe(true);
  });
});
