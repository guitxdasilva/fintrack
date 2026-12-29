/**
 * Demo account with a few months of realistic data: cards with closing and
 * due days, fixed bills and salary, installment purchases, a refund,
 * budgets, comments and goals. Dates are relative to today, so the
 * dashboard, bills and projection always have something to show.
 *
 * Only runs against a local database (it deletes and recreates the demo
 * user). Login: demo@finplanix.app / demo12345
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { dateOnly, todayInBrazil } from "../src/lib/dates";
import { DEFAULT_CATEGORIES } from "../src/modules/categories/domain/default-categories";
import { buildTransactionRows, type NewTransactionInput } from "../src/modules/transactions/domain/build";

const DATABASE_URL = process.env.DATABASE_URL ?? "";
const host = (() => {
  try {
    return new URL(DATABASE_URL).hostname;
  } catch {
    return "";
  }
})();
if (host !== "localhost" && host !== "127.0.0.1") {
  console.error(`Seed only runs against a local database (got "${host || "nothing"}"). Set DATABASE_URL to localhost.`);
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) });

const EMAIL = "demo@finplanix.app";
const today = todayInBrazil();
const Y = today.getUTCFullYear();
const M = today.getUTCMonth();
const D = today.getUTCDate();
/** Calendar date `months` from the current month, on `day`. */
const on = (months: number, day: number) => dateOnly(Y, M + months, day);

async function main() {
  await prisma.user.deleteMany({ where: { email: EMAIL } });

  const user = await prisma.user.create({
    data: {
      name: "Ana Souza",
      email: EMAIL,
      password: await bcrypt.hash("demo12345", 10),
      emailVerified: new Date(),
      hasCompletedTour: true,
      initialBalance: 6200,
      initialBalanceDate: on(-1, 28),
    },
  });

  const budgets: Record<string, number> = {
    Alimentação: 1800,
    Transporte: 450,
    Lazer: 600,
    Assinaturas: 150,
    Roupas: 400,
  };
  await prisma.category.createMany({
    data: DEFAULT_CATEGORIES.map((c) => ({ ...c, userId: user.id, budget: budgets[c.name] ?? null })),
  });
  await prisma.category.create({
    data: { name: "Mercado", icon: "🛒", color: "#16a34a", type: "EXPENSE", budget: 1400, userId: user.id },
  });
  const categories = await prisma.category.findMany({ where: { userId: user.id } });
  const cat = (name: string) => categories.find((c) => c.name === name)!.id;

  const nubank = await prisma.card.create({
    data: { name: "Nubank", icon: "💜", closingDayType: "FIXED", closingDayValue: 28, dueDay: 5, userId: user.id },
  });
  const inter = await prisma.card.create({
    data: { name: "Inter", icon: "🧡", closingDayType: "BEFORE_END", closingDayValue: 7, dueDay: 10, userId: user.id },
  });
  const cards = { Nubank: nubank, Inter: inter };

  type Entry = Omit<NewTransactionInput, "categoryId" | "cardId" | "type"> & {
    type?: NewTransactionInput["type"];
    category: string;
    card?: keyof typeof cards;
    author?: string;
  };

  async function add(entry: Entry) {
    const card = entry.card ? cards[entry.card] : null;
    const { rows } = buildTransactionRows(
      user.id,
      { ...entry, type: entry.type ?? "EXPENSE", categoryId: cat(entry.category), cardId: card?.id ?? null },
      card
    );
    // Everything due before today is paid; the rest is pending
    await prisma.transaction.createMany({
      data: rows.map((r) => ({ ...r, author: entry.author ?? null, paid: r.date < today })),
    });
  }

  // Fixed income and bills, from three months ago into next year
  const fixed = (description: string, amount: number, category: string, day: number, type: "INCOME" | "EXPENSE" = "EXPENSE") =>
    add({ description, amount, category, type, date: on(-3, day), isFixed: true, fixedMonths: 15 });
  await fixed("Salário", 7800, "Salário", 5, "INCOME");
  await fixed("Aluguel", 1900, "Moradia", 10);
  await fixed("Condomínio", 520, "Moradia", 10);
  await fixed("Internet", 120, "Moradia", 15);
  await fixed("Energia", 210, "Moradia", 20);
  await fixed("Academia", 99, "Saúde", 20);
  await fixed("Inglês", 340, "Educação", 12);

  // Installment purchases
  await add({ description: "Smart TV 55\"", amount: 2400, category: "Lazer", date: on(-2, 14), paymentType: "CARD", card: "Inter", cardType: "CREDIT", installments: 10 });
  await add({ description: "Notebook", amount: 4800, category: "Educação", date: on(-4, 3), paymentType: "CARD", card: "Nubank", cardType: "CREDIT", installments: 12 });
  await add({ description: "Geladeira", amount: 3600, category: "Moradia", date: on(-1, 20), paymentType: "CARD", card: "Nubank", cardType: "CREDIT", installments: 6 });

  // Day-to-day spending of the last months and this one
  const everyday: [string, number, string, keyof typeof cards | "PIX", number][] = [
    ["Mercado Bourbon", 412.35, "Mercado", "Nubank", 3],
    ["Padaria", 38.9, "Alimentação", "PIX", 4],
    ["Uber", 27.5, "Transporte", "Nubank", 6],
    ["Restaurante Japonês", 186, "Alimentação", "Inter", 8],
    ["Farmácia", 74.8, "Saúde", "PIX", 9],
    ["Netflix", 55.9, "Assinaturas", "Nubank", 11],
    ["Spotify", 21.9, "Assinaturas", "Nubank", 11],
    ["Mercado Zaffari", 356.2, "Mercado", "Inter", 13],
    ["Combustível", 220, "Transporte", "Nubank", 15],
    ["Cinema", 64, "Lazer", "Inter", 17],
    ["Ifood", 89.9, "Alimentação", "Nubank", 18],
    ["Mercado Bourbon", 298.6, "Mercado", "Nubank", 21],
    ["Camiseta", 129.9, "Roupas", "Inter", 23],
    ["Uber", 31.2, "Transporte", "Nubank", 24],
  ];
  for (const months of [-2, -1, 0]) {
    for (const [description, amount, category, pay, day] of everyday) {
      if (months === 0 && day > D) continue;
      const scale = months === -1 ? 1.08 : months === -2 ? 0.94 : 1;
      await add({
        description,
        amount: Math.round(amount * scale * 100) / 100,
        category,
        date: on(months, day),
        type: "EXPENSE",
        ...(pay === "PIX" ? { paymentType: "PIX" } : { paymentType: "CARD", card: pay, cardType: "CREDIT" }),
        author: months === 0 && ["Ifood", "Cinema", "Padaria"].includes(description) ? "Thaísy" : undefined,
      });
    }
  }
  if (M === 11) {
    await add({ description: "Presentes de Natal", amount: 980, category: "Lazer", date: on(0, Math.min(D, 19)), paymentType: "CARD", card: "Nubank", cardType: "CREDIT", author: "Thaísy" });
    await add({ description: "Ceia de Natal", amount: 420, category: "Mercado", date: on(0, Math.min(D, 23)), paymentType: "PIX" });
  }
  await add({ description: "Freelance landing page", amount: 1500, category: "Freelance", type: "INCOME", date: on(0, Math.min(D, 16)), paymentType: "PIX" });

  // A partial refund on this month's Inter purchase
  const shirt = await prisma.transaction.findFirst({
    where: { userId: user.id, description: "Camiseta", cardId: inter.id },
    orderBy: { date: "desc" },
  });
  if (shirt) {
    await prisma.transaction.create({
      data: {
        amount: 40,
        type: "INCOME",
        isRefund: true,
        refundOfId: shirt.id,
        description: "Reembolso: Camiseta",
        date: shirt.date,
        purchaseDate: shirt.purchaseDate,
        paymentType: "CARD",
        cardId: inter.id,
        cardType: "CREDIT",
        categoryId: shirt.categoryId,
        paid: true,
        userId: user.id,
      },
    });
  }

  await prisma.periodNote.createMany({
    data: [
      { kind: "MONTH", periodStart: on(0, 1), text: M === 11 ? "Dezembro: presentes de Natal e ceia em casa. Mercado acima do normal." : "Mês com gastos extras de casa.", author: "Ana Souza", userId: user.id },
      { kind: "MONTH", periodStart: on(0, 1), text: "Freela da landing page entrou e cobriu a geladeira.", author: "Thaísy", userId: user.id },
      { kind: "MONTH", periodStart: on(3, 1), text: "IPVA e material escolar: guardar R$ 2.000 até lá.", author: "Ana Souza", userId: user.id },
    ],
  });

  await prisma.goal.createMany({
    data: [
      { name: "Reserva de emergência", targetAmount: 30000, currentAmount: 18400, deadline: on(9, 30), userId: user.id },
      { name: "Viagem para o Chile", targetAmount: 12000, currentAmount: 7300, deadline: on(6, 15), userId: user.id },
      { name: "Troca do celular", targetAmount: 4500, currentAmount: 4500, userId: user.id },
    ],
  });

  const count = await prisma.transaction.count({ where: { userId: user.id } });
  console.log(`Demo account ready: ${EMAIL} / demo12345 (${count} transactions)`);
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
