import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { formatDateOnly, todayInBrazil } from "@/lib/dates";
import { isValidMuseToken, museUserId } from "@/lib/muse/auth";
import { museTransactionSchema, toQuickEntry } from "@/lib/muse/entry";
import { saveQuickEntry, userCards } from "@/lib/quick-entry/save";

export const runtime = "nodejs";

/**
 * Entries sent by Meta's Muse assistant (from the user's WhatsApp chat with it).
 * Saved like WhatsApp quick entries: marked for review in the app.
 *
 * Retries with the same `idempotencyKey` don't duplicate: the key is kept in
 * the WhatsappMessage table (`muse:<key>`, status "MUSE"), whose unique
 * message id already guards WhatsApp deliveries.
 */
export async function POST(request: NextRequest) {
  if (!isValidMuseToken(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  const userId = await museUserId();
  if (!userId) {
    return NextResponse.json({ error: "Conta do Muse não configurada" }, { status: 503 });
  }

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
  const draft = toQuickEntry(input, cards, formatDateOnly(todayInBrazil()));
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
    if (previous?.userId !== userId) {
      return NextResponse.json({ error: "idempotencyKey já usado" }, { status: 409 });
    }
    return NextResponse.json({ data: { duplicate: true, id: previous.createdRef } });
  }

  try {
    const saved = await saveQuickEntry(userId, draft.entry, cards, "MUSE");
    if (!saved.ok) {
      await prisma.whatsappMessage.delete({ where: { id: recordId } });
      return NextResponse.json({ error: saved.error }, { status: 422 });
    }
    await prisma.whatsappMessage.update({
      where: { id: recordId },
      data: { status: "MUSE", createdRef: saved.createdRef },
    });

    const { entry } = saved;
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
        },
      },
      { status: 201 }
    );
  } catch (error) {
    // Let a retry with the same key try again
    await prisma.whatsappMessage.delete({ where: { id: recordId } }).catch(() => {});
    console.error("Muse entry failed", (error as Error).message);
    return NextResponse.json({ error: "Erro ao salvar lançamento" }, { status: 500 });
  }
}
