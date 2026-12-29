import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/modules/auth/server/auth";
import { prisma } from "@/lib/prisma";
import { formatPhone } from "@/modules/whatsapp/domain/phone";

function senderName(phone: { label: string | null; phone: string } | null): string | null {
  if (!phone) return null;
  return phone.label || formatPhone(phone.phone);
}

/**
 * What came from WhatsApp and still needs the user: transactions to check
 * (one item per installment series) and messages that were not understood.
 */
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }
    const userId = session.user.id;

    const [rows, messages] = await Promise.all([
      prisma.transaction.findMany({
        where: { userId, needsReview: true },
        include: { category: true, card: true },
        orderBy: [{ createdAt: "desc" }, { currentInstallment: "asc" }],
        take: 200,
      }),
      prisma.whatsappMessage.findMany({
        where: { userId, status: "UNPARSED" },
        select: { id: true, text: true, createdAt: true, phone: { select: { label: true, phone: true } } },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
    ]);

    // One item per series: its first pending installment
    const seen = new Set<string>();
    const transactions = rows.filter((row) => {
      if (!row.installmentGroupId) return true;
      if (seen.has(row.installmentGroupId)) return false;
      seen.add(row.installmentGroupId);
      return true;
    });

    // Who sent each entry: the message that created it points to the row or its series
    const refs = transactions.map((t) => t.installmentGroupId ?? t.id);
    const origins = await prisma.whatsappMessage.findMany({
      where: { userId, status: "SAVED", createdRef: { in: refs } },
      select: { createdRef: true, phone: { select: { label: true, phone: true } } },
    });
    const senderByRef = new Map(origins.map((o) => [o.createdRef, senderName(o.phone)]));

    return NextResponse.json({
      data: {
        transactions: transactions.map((t) => ({
          ...t,
          sender: senderByRef.get(t.installmentGroupId ?? t.id) ?? t.author ?? null,
        })),
        messages: messages.map(({ phone, ...m }) => ({ ...m, sender: senderName(phone) })),
      },
    });
  } catch {
    return NextResponse.json({ error: "Erro ao buscar revisão" }, { status: 500 });
  }
}

const actionSchema = z.discriminatedUnion("action", [
  /** Marks transactions (and the rest of their series) as checked; all when `ids` is omitted. */
  z.object({ action: z.literal("approve"), ids: z.array(z.string().min(1)).max(200).optional() }),
  /** Drops a message that was not understood. */
  z.object({ action: z.literal("dismiss"), messageId: z.string().min(1) }),
]);

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }
    const userId = session.user.id;

    const result = actionSchema.safeParse(await request.json());
    if (!result.success) {
      return NextResponse.json({ error: "Ação inválida" }, { status: 400 });
    }

    if (result.data.action === "dismiss") {
      const updated = await prisma.whatsappMessage.updateMany({
        where: { id: result.data.messageId, userId, status: "UNPARSED" },
        data: { status: "DISMISSED" },
      });
      return NextResponse.json({ data: { count: updated.count } });
    }

    const ids = result.data.ids;
    let where: Record<string, unknown> = { userId, needsReview: true };
    if (ids) {
      const picked = await prisma.transaction.findMany({
        where: { id: { in: ids }, userId },
        select: { installmentGroupId: true },
      });
      const groups = picked.map((p) => p.installmentGroupId).filter((g): g is string => !!g);
      where = { ...where, OR: [{ id: { in: ids } }, { installmentGroupId: { in: groups } }] };
    }

    const updated = await prisma.transaction.updateMany({ where, data: { needsReview: false } });
    return NextResponse.json({ data: { count: updated.count } });
  } catch {
    return NextResponse.json({ error: "Erro ao salvar revisão" }, { status: 500 });
  }
}
