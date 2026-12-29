import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { formatDateOnlyUTC, todayInBrazil } from "@/lib/dates";
import { withMuse } from "@/modules/muse/server/auth";
import { findCard, museTransactionSchema, toQuickEntry } from "@/modules/muse/domain/entry";
import { findByName, parsePeriod, periodWhere } from "@/modules/muse/domain/period";
import { collapseInstallments, museRowSelect, presentRow, totals, type MuseRow } from "@/modules/muse/domain/present";
import { fold } from "@/modules/quick-entry/domain/fold";
import { saveQuickEntry, userCards } from "@/modules/quick-entry/server/save";
import { sendPush } from "@/modules/notifications/server/send";
import { museSavedPush } from "@/modules/whatsapp/domain/messages";

export const runtime = "nodejs";

const MAX_LIMIT = 200;

/**
 * Lists the account's transactions with totals.
 * Query: month=YYYY-MM | from&to=YYYY-MM-DD | period=week[&date]; category,
 * card, author, type (EXPENSE|INCOME), q (text in the description), limit.
 */
export function GET(request: NextRequest) {
  return withMuse(request, async ({ userId }) => {
    const params = request.nextUrl.searchParams;
    const period = parsePeriod(params, todayInBrazil());
    if ("error" in period) return NextResponse.json({ error: period.error }, { status: 400 });

    const filters: Record<string, unknown>[] = [periodWhere(period)];

    const categoryName = params.get("category");
    if (categoryName) {
      const categories = await prisma.category.findMany({ where: { userId }, select: { id: true, name: true } });
      const category = findByName(categories, categoryName);
      if (!category) {
        return NextResponse.json(
          { error: `Categoria "${categoryName}" não encontrada. Categorias: ${categories.map((c) => c.name).join(", ")}` },
          { status: 400 }
        );
      }
      filters.push({ categoryId: category.id });
    }

    const cardName = params.get("card");
    if (cardName) {
      const cards = await userCards(userId);
      const card = findCard(cards, cardName);
      if (!card) {
        return NextResponse.json(
          { error: `Cartão "${cardName}" não encontrado. Cartões: ${cards.map((c) => c.name).join(", ")}` },
          { status: 400 }
        );
      }
      filters.push({ cardId: card.id });
    }

    const type = params.get("type")?.toUpperCase();
    if (type === "EXPENSE") filters.push({ OR: [{ type: "EXPENSE" }, { isRefund: true }] });
    else if (type === "INCOME") filters.push({ type: "INCOME", isRefund: false });

    const author = params.get("author");
    const q = params.get("q");
    const limit = Math.min(Math.max(Number(params.get("limit")) || 50, 1), MAX_LIMIT);

    const loaded = (await prisma.transaction.findMany({
      where: { userId, AND: filters },
      select: museRowSelect,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    })) as MuseRow[];

    // Name filters are matched ignoring case and accents
    let rows = loaded;
    if (author) rows = rows.filter((t) => t.author && fold(t.author).includes(fold(author)));
    if (q) rows = rows.filter((t) => fold(t.description).includes(fold(q)));
    if (period.kind === "range") rows = collapseInstallments(rows);

    return NextResponse.json({
      data: {
        period: { label: period.label, from: formatDateOnlyUTC(period.start), to: formatDateOnlyUTC(period.end) },
        totals: totals(rows),
        transactions: rows.slice(0, limit).map(presentRow),
        truncated: rows.length > limit,
      },
    });
  });
}

/**
 * Entries sent by Muse: saved like WhatsApp quick entries (marked for review),
 * with the token's person as the author.
 *
 * Retries with the same `idempotencyKey` don't duplicate: the key is kept in
 * the WhatsappMessage table (`muse:<key>`), whose unique message id already
 * guards WhatsApp deliveries.
 */
export function POST(request: NextRequest) {
  return withMuse(request, async ({ userId, author }) => {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
    }
    const parsed = museTransactionSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return NextResponse.json({ error: `${issue.path.join(".") || "body"}: ${issue.message}` }, { status: 400 });
    }
    const input = parsed.data;

    const cards = await userCards(userId);
    const draft = toQuickEntry(input, cards, formatDateOnlyUTC(todayInBrazil()));
    if (!draft.ok) return NextResponse.json({ error: draft.error }, { status: 400 });

    const key = `muse:${input.idempotencyKey}`;
    let recordId: string;
    try {
      recordId = (
        await prisma.whatsappMessage.create({
          data: { waMessageId: key, text: `${input.description} ${input.amount}`, status: "MUSE_PROCESSING", userId },
          select: { id: true },
        })
      ).id;
    } catch (error) {
      if ((error as { code?: string })?.code !== "P2002") throw error;
      const previous = await prisma.whatsappMessage.findUnique({
        where: { waMessageId: key },
        select: { userId: true, createdRef: true },
      });
      if (!previous || previous.userId !== userId) {
        return NextResponse.json({ error: "idempotencyKey já usado" }, { status: 409 });
      }
      return NextResponse.json({ data: { duplicate: true, id: previous.createdRef } });
    }

    try {
      const saved = await saveQuickEntry(userId, draft.entry, cards, "MUSE", author);
      if (!saved.ok) {
        await prisma.whatsappMessage.delete({ where: { id: recordId } });
        return NextResponse.json({ error: saved.error }, { status: 422 });
      }
      await prisma.whatsappMessage.update({
        where: { id: recordId },
        data: { status: "MUSE", createdRef: saved.createdRef },
      });

      const { entry } = saved;
      // Best effort: a failed notification never fails the entry
      await sendPush(
        userId,
        museSavedPush(entry, saved.card?.name ?? null, saved.category.name, author, saved.createdRef),
        { kind: "muse" }
      ).catch((error) => console.warn("Muse push failed", (error as Error).message));

      return NextResponse.json(
        {
          data: {
            duplicate: false,
            id: saved.createdRef,
            description: entry.description,
            amount: entry.amount,
            type: entry.type,
            date: entry.date,
            category: saved.category.name,
            paymentType: entry.paymentType,
            card: saved.card?.name ?? null,
            cardType: entry.cardType,
            installments: entry.installments,
            author,
          },
        },
        { status: 201 }
      );
    } catch (error) {
      // Let a retry with the same key try again
      await prisma.whatsappMessage.delete({ where: { id: recordId } }).catch(() => {});
      throw error;
    }
  });
}
