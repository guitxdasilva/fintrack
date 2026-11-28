import { describe, expect, it, vi } from "vitest";

vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("../../prisma", () => ({ prisma: {} }));

const { budgetAlertMessage, monthKey, pendingAlerts } = await import("../budget-alerts");

/** Intl puts a no-break space after "R$" */
const plain = <T extends object>(o: T) =>
  JSON.parse(JSON.stringify(o).replace(/\u00a0/g, " ")) as T;

const usage = (spent: number, budget = 400, id = "lazer") => ({
  categoryId: id,
  categoryName: "Lazer",
  categoryIcon: "🎮",
  categoryColor: "#000",
  budget,
  spent,
  percentage: Math.round((spent / budget) * 100),
});

describe("pendingAlerts", () => {
  it("notifies each threshold once", () => {
    expect(pendingAlerts([usage(190)], new Set())).toEqual([]);
    expect(pendingAlerts([usage(200)], new Set())).toMatchObject([{ threshold: 50, reached: [50] }]);
    expect(pendingAlerts([usage(300)], new Set(["lazer:50"]))).toEqual([]);
    expect(pendingAlerts([usage(320)], new Set(["lazer:50"]))).toMatchObject([{ threshold: 80, reached: [80] }]);
    expect(pendingAlerts([usage(390)], new Set(["lazer:50", "lazer:80"]))).toEqual([]);
    expect(pendingAlerts([usage(400)], new Set(["lazer:50", "lazer:80"]))).toMatchObject([{ threshold: 100, reached: [100] }]);
    expect(pendingAlerts([usage(500)], new Set(["lazer:50", "lazer:80", "lazer:100"]))).toEqual([]);
  });

  it("jumps straight to the highest threshold when a big purchase crosses several", () => {
    expect(pendingAlerts([usage(450)], new Set())).toMatchObject([{ threshold: 100, reached: [50, 80, 100] }]);
    expect(pendingAlerts([usage(330)], new Set())).toMatchObject([{ threshold: 80, reached: [50, 80] }]);
  });

  it("ignores categories without a positive budget", () => {
    expect(pendingAlerts([usage(10, 0)], new Set())).toEqual([]);
  });
});

describe("budgetAlertMessage", () => {
  it("tells at 50% how much is left", () => {
    const [alert] = pendingAlerts([usage(210)], new Set());
    expect(plain(budgetAlertMessage(alert, "2026-11", true))).toMatchObject({
      title: "🟡 🎮 Lazer chegou a 53% do orçamento",
      body: "R$ 210,00 de R$ 400,00 este mês. Restam R$ 190,00.",
    });
  });

  it("warns at 80% with what is left", () => {
    const [alert] = pendingAlerts([usage(340)], new Set(["lazer:50"]));
    expect(plain(budgetAlertMessage(alert, "2026-11", true))).toEqual({
      title: "⚠️ 🎮 Lazer chegou a 85% do orçamento",
      body: "R$ 340,00 de R$ 400,00 este mês. Restam R$ 60,00.",
      url: "/budget?month=10&year=2026",
      tag: "budget-lazer-2026-11",
    });
  });

  it("says how much it went over, naming a future month", () => {
    const [alert] = pendingAlerts([usage(430)], new Set());
    const message = plain(budgetAlertMessage(alert, "2026-12", false));
    expect(message.title).toBe("🚨 🎮 Lazer: orçamento estourado");
    expect(message.body).toBe("R$ 430,00 de R$ 400,00 em dezembro (108%). R$ 30,00 acima do limite.");
  });

  it("builds month keys", () => {
    expect(monthKey(2026, 0)).toBe("2026-01");
    expect(monthKey(2026, 11)).toBe("2026-12");
  });
});
