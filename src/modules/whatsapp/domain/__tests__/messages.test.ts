import { describe, expect, it } from "vitest";
import type { QuickEntry } from "@/modules/quick-entry/domain/parse";
import { HELP_PUSH, savedPush, undonePush, unparsedPush } from "../messages";

const nbsp = (s: string) => s.replace(/\u00a0/g, " ");

const entry: QuickEntry = {
  amount: 22,
  type: "EXPENSE",
  description: "Viezzer",
  date: "2026-11-24",
  paymentType: "CARD",
  cardType: "CREDIT",
  cardId: "san",
  installments: null,
  categoryHint: null,
};

describe("WhatsApp push messages", () => {
  it("confirms a saved entry", () => {
    const push = savedPush(entry, "Santander", "Mercado");
    expect(push.title).toBe("✅ Lançado: Viezzer");
    expect(nbsp(push.body)).toBe("R$ 22,00 · Crédito Santander · Mercado · 24/11. Toque para revisar.");
    expect(push.url).toBe("/transactions");
  });

  it("shows installments and income", () => {
    expect(nbsp(savedPush({ ...entry, amount: 300, installments: 3 }, "Santander", "Lazer").body)).toMatch(
      /^3x de R\$ 100,00 · Crédito Santander/
    );
    expect(savedPush({ ...entry, type: "INCOME", paymentType: "PIX", cardType: null }, null, "Salário").title).toBe(
      "💰 Lançado: Viezzer"
    );
  });

  it("quotes a message that was not understood, shortened", () => {
    expect(unparsedPush("compra no mercado", "Não encontrei o valor").body).toBe(
      '"compra no mercado": não encontrei o valor. Toque para completar no app.'
    );
    expect(unparsedPush("x".repeat(80), "Erro").body).toMatch(/^"x{57}\.\.\.": erro\./);
  });

  it("tells what was undone", () => {
    expect(nbsp(undonePush({ description: "Viezzer", amount: 22 }).body)).toBe("Viezzer · R$ 22,00 foi desfeito.");
    expect(undonePush(null).title).toBe("Nada para desfazer");
    expect(HELP_PUSH.body).toMatch(/desfazer/);
  });
});
