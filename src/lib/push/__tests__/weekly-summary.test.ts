import { describe, expect, it, vi } from "vitest";

vi.mock("../../prisma", () => ({ prisma: {} }));

const { budgetsLine, weeklySummaryMessage } = await import("../weekly-summary");

const b = (name: string, spent: number, budget: number) => ({
  categoryId: name,
  categoryName: name,
  categoryIcon: null,
  categoryColor: "#000",
  budget,
  spent,
  percentage: Math.round((spent / budget) * 100),
});

describe("weekly summary", () => {
  it("lists the fullest budgets first, flagging 80% and 100%", () => {
    expect(
      budgetsLine([b("Mercado", 300, 500), b("Transporte", 330, 300), b("Lazer", 380, 400), b("Pets", 10, 200), b("Saúde", 0, 100)])
    ).toBe("🚨 Transporte 110% · ⚠️ Lazer 95% · Mercado 60% · Pets 5%");
  });

  it("builds the notification", () => {
    const message = weeklySummaryMessage(620, [b("Lazer", 380, 400)]);
    expect(message.title.replace(/ /g, " ")).toBe("📊 Semana: R$ 620,00 gastos");
    expect(message.body).toBe("Orçamentos do mês: ⚠️ Lazer 95%");
    expect(message.url).toBe("/budget");
  });

  it("suggests budgets when there are none", () => {
    expect(weeklySummaryMessage(0, []).body).toMatch(/Defina orçamentos/);
  });
});
