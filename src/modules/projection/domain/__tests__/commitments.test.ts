import { describe, expect, it } from "vitest";
import { dateOnly } from "@/lib/dates";
import { buildCommitments, type CommitmentRow } from "../commitments";

const START = { month: 11, year: 2026 }; // Dec/2026

function row(overrides: Partial<CommitmentRow> & { month: number; year: number }): CommitmentRow {
  const { month, year, ...rest } = overrides;
  return {
    amount: 100,
    type: "EXPENSE",
    description: "Item",
    date: dateOnly(year, month, 10),
    isFixed: false,
    isRefund: false,
    paid: false,
    installmentGroupId: null,
    installments: null,
    currentInstallment: null,
    category: null,
    card: null,
    ...rest,
  };
}

/** Installment n of `total` in the given month. */
function parcel(n: number, total: number, month: number, year: number, amount = 200): CommitmentRow {
  return row({
    month,
    year,
    amount,
    description: `Notebook (${n}/${total})`,
    installmentGroupId: "nb",
    installments: total,
    currentInstallment: n,
    card: { name: "Nubank" },
  });
}

describe("buildCommitments", () => {
  it("lays out an installment purchase by month and finds when it ends", () => {
    // 8/10 in Dec, 9/10 in Jan, 10/10 in Feb
    const rows = [parcel(8, 10, 11, 2026), parcel(9, 10, 0, 2027), parcel(10, 10, 1, 2027)];
    const { series, endingInstallments } = buildCommitments(rows, START, 4);

    expect(series).toHaveLength(1);
    expect(series[0]).toMatchObject({
      kind: "installments",
      description: "Notebook",
      cardName: "Nubank",
      amounts: [200, 200, 200, 0],
      installments: { total: 10, firstInWindow: 8, endsAt: { month: 1, year: 2027 }, remaining: 600 },
    });
    expect(endingInstallments).toEqual([0, 0, 200, 0]);
  });

  it("counts installments that continue after the window", () => {
    const rows = [parcel(1, 12, 11, 2026), parcel(2, 12, 0, 2027)];
    const [s] = buildCommitments(rows, START, 2).series;

    expect(s.installments).toMatchObject({ endsAt: { month: 10, year: 2027 }, remaining: 2400 });
  });

  it("treats fixed series as fixed, lists income first", () => {
    const rows = [
      row({ month: 11, year: 2026, isFixed: true, installmentGroupId: "rent", description: "Aluguel", amount: 1500 }),
      row({ month: 0, year: 2027, isFixed: true, installmentGroupId: "rent", description: "Aluguel", amount: 1500 }),
      row({ month: 11, year: 2026, isFixed: true, installmentGroupId: "sal", description: "Salário", type: "INCOME", amount: 5000 }),
    ];
    const { series } = buildCommitments(rows, START, 2);

    expect(series.map((s) => [s.description, s.kind, s.installments])).toEqual([
      ["Salário", "fixed", null],
      ["Aluguel", "fixed", null],
    ]);
    expect(series[1].amounts).toEqual([1500, 1500]);
  });

  it("splits the first month's expenses into paid and still to pay", () => {
    const rows = [
      row({ month: 11, year: 2026, amount: 50, paid: true }),
      row({ month: 11, year: 2026, amount: 30 }),
      row({ month: 11, year: 2026, amount: 20 }),
      row({ month: 11, year: 2026, amount: 999, type: "INCOME" }),
      row({ month: 0, year: 2027, amount: 999 }),
    ];
    expect(buildCommitments(rows, START, 2).current).toEqual({
      paidExpense: 50,
      pendingExpense: 50,
      pendingCount: 2,
    });
  });

  it("ignores refunds and rows outside the window", () => {
    const rows = [
      row({ month: 10, year: 2026, installmentGroupId: "old" }),
      row({ month: 11, year: 2026, type: "INCOME", isRefund: true, installmentGroupId: "r" }),
    ];
    expect(buildCommitments(rows, START, 2).series).toEqual([]);
  });

  it("orders installments by the one that ends first", () => {
    const rows = [
      { ...parcel(1, 3, 11, 2026), installmentGroupId: "long" },
      { ...parcel(5, 5, 11, 2026), installmentGroupId: "short", description: "Celular (5/5)" },
    ];
    expect(buildCommitments(rows, START, 1).series.map((s) => s.description)).toEqual([
      "Celular",
      "Notebook",
    ]);
  });
});
