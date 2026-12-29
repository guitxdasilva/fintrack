import { describe, expect, it } from "vitest";
import { takeCategoryName } from "../category";

const categories = [
  { id: "lazer", name: "Lazer" },
  { id: "pets", name: "Pets" },
  { id: "transporte", name: "Transporte" },
  { id: "saude", name: "Saúde" },
  { id: "cuidados", name: "Cuidados" },
  { id: "cuidados-pessoais", name: "Cuidados pessoais" },
  { id: "mercado", name: "Mercado" },
];

describe("takeCategoryName", () => {
  it.each([
    ["Galeto Lazer", "Galeto", "lazer"],
    ["Lazer Lanche", "Lanche", "lazer"],
    ["Lazer Almoço lelo", "Almoço lelo", "lazer"],
    ["Gasolina Transporte", "Gasolina", "transporte"],
    ["Cobasi ração e coleiras Pets", "Cobasi ração e coleiras", "pets"],
    ["Farmácia saude", "Farmácia", "saude"],
    ["Shampoo cuidados pessoais", "Shampoo", "cuidados-pessoais"],
    ["Viezzer, mercado", "Viezzer", "mercado"],
  ])("%s → %s (%s)", (text, description, categoryId) => {
    expect(takeCategoryName(text, categories)).toEqual({ description, categoryId });
  });

  it("only matches whole words", () => {
    expect(takeCategoryName("Supermercado Zaffari", categories)).toEqual({
      description: "Supermercado Zaffari",
      categoryId: null,
    });
    expect(takeCategoryName("Petshop", categories).categoryId).toBeNull();
  });

  it("keeps a description that is only the category name", () => {
    expect(takeCategoryName("Mercado", categories)).toEqual({ description: "Mercado", categoryId: null });
  });
});
