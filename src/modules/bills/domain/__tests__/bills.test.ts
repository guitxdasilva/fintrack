import { describe, expect, it } from "vitest";
import { dateOnly } from "@/lib/dates";
import { billCheckpoints, buildBills, type BillCard, type BillTransaction } from "../bills";

const MONTH = { month: 11, year: 2026 }; // Dec/2026
const TODAY = "2026-12-10";

let seq = 0;
function tx(day: number, amount: number, overrides: Partial<BillTransaction> = {}): BillTransaction {
  return {
    id: `t${++seq}`,
    amount,
    type: "EXPENSE",
    description: "Item",
    date: dateOnly(2026, 11, day),
    paid: false,
    isFixed: false,
    isRefund: false,
    installmentGroupId: null,
    installments: null,
    currentInstallment: null,
    paymentType: "PIX",
    cardId: null,
    category: { name: "Casa", icon: "🏠", color: "#000" },
    ...overrides,
  };
}

function card(dueDay: number | null, rows: BillTransaction[]): BillCard {
  return { id: "nu", name: "Nubank", icon: "💳", dueDay, rows };
}

describe("buildBills", () => {
  it("turns a card's invoice into one bill due on its due day, net of refunds", () => {
    const rows = [
      tx(1, 300, { paymentType: "CARD", cardId: "nu" }),
      tx(1, 200, { paymentType: "CARD", cardId: "nu" }),
      tx(1, 50, { type: "INCOME", isRefund: true, cardId: "nu" }),
    ];
    const { bills } = buildBills([card(5, rows)], [], MONTH, TODAY);

    expect(bills).toHaveLength(1);
    expect(bills[0]).toMatchObject({
      kind: "invoice",
      title: "Fatura Nubank",
      dueDate: "2026-12-05",
      amount: 450,
      pending: 450,
      overdue: true,
      count: 2,
      dueDayMissing: false,
    });
  });

  it("subtracts purchases already paid, and a fully paid invoice is paid", () => {
    const partly = [tx(1, 300, { paid: true }), tx(1, 200)];
    expect(buildBills([card(15, partly)], [], MONTH, TODAY).bills[0]).toMatchObject({
      pending: 200,
      paid: false,
      overdue: false,
    });

    const all = [tx(1, 300, { paid: true })];
    expect(buildBills([card(15, all)], [], MONTH, TODAY).bills[0]).toMatchObject({ pending: 0, paid: true });
  });

  it("puts an invoice without due day on the month's last day and skips empty invoices", () => {
    const { bills } = buildBills([card(null, [tx(1, 100)]), { ...card(5, []), id: "empty" }], [], MONTH, TODAY);
    expect(bills).toHaveLength(1);
    expect(bills[0]).toMatchObject({ dueDate: "2026-12-31", dueDayMissing: true });
  });

  it("clamps the due day to short months", () => {
    const { bills } = buildBills([card(31, [tx(1, 100)])], [], { month: 1, year: 2027 }, TODAY);
    expect(bills[0].dueDate).toBe("2027-02-28");
  });

  it("lists fixed bills, installments, boletos and anything scheduled, not past spending", () => {
    const others = [
      tx(20, 1500, { isFixed: true, description: "Aluguel" }),
      tx(3, 120, { isFixed: true, description: "Internet", paid: true }),
      tx(8, 90, { isFixed: true, description: "Luz" }),
      tx(15, 400, { installmentGroupId: "g", installments: 6, currentInstallment: 2, description: "Curso (2/6)" }),
      tx(4, 200, { paymentType: "BANK_SLIP", description: "IPVA" }),
      tx(25, 60, { description: "Presente agendado" }),
      tx(2, 35, { description: "Padaria" }),
      tx(10, 35, { description: "Uber hoje" }),
      tx(12, 5000, { type: "INCOME", isFixed: true, description: "Salário" }),
    ];
    const { bills } = buildBills([], others, MONTH, TODAY);

    expect(bills.map((b) => [b.title, b.dueDate, b.pending, b.overdue])).toEqual([
      ["Internet", "2026-12-03", 0, false],
      ["IPVA", "2026-12-04", 200, true],
      ["Luz", "2026-12-08", 90, true],
      ["Curso", "2026-12-15", 400, false],
      ["Aluguel", "2026-12-20", 1500, false],
      ["Presente agendado", "2026-12-25", 60, false],
    ]);
    expect(bills.find((b) => b.title === "Curso")?.details).toBe("Casa · 2/6");
  });

  it("sums the month", () => {
    const others = [tx(20, 1500, { isFixed: true }), tx(3, 120, { isFixed: true, paid: true }), tx(8, 90, { isFixed: true })];
    expect(buildBills([card(5, [tx(1, 500)])], others, MONTH, TODAY).summary).toEqual({
      total: 2210,
      paid: 120,
      pending: 2090,
      overdue: 590,
    });
  });
});

describe("billCheckpoints", () => {
  it("groups by due date with how much to pay up to each one", () => {
    const others = [
      tx(20, 1500, { isFixed: true }),
      tx(20, 100, { isFixed: true }),
      tx(5, 80, { isFixed: true, paid: true }),
    ];
    const { bills } = buildBills([card(5, [tx(1, 900)])], others, MONTH, TODAY);
    const checkpoints = billCheckpoints(bills);

    expect(checkpoints.map((c) => [c.dueDate, c.bills.length, c.pending, c.cumulative])).toEqual([
      ["2026-12-05", 2, 900, 900],
      ["2026-12-20", 2, 1600, 2500],
    ]);
  });
});
