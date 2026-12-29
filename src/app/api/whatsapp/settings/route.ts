import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/modules/auth/server/auth";
import { prisma } from "@/lib/prisma";
import { formatPhone, isValidPhone, normalizePhone, phoneKey } from "@/modules/whatsapp/domain/phone";

const MAX_PHONES = 5;

const addSchema = z.object({
  phone: z.string().min(1).max(30),
  label: z.string().trim().max(30).optional(),
});

function botNumber(): string | null {
  return process.env.WHATSAPP_DISPLAY_NUMBER || null;
}

async function settingsOf(userId: string) {
  const phones = await prisma.whatsappPhone.findMany({
    where: { userId },
    select: { id: true, phone: true, label: true },
    orderBy: { createdAt: "asc" },
  });
  return {
    phones: phones.map((p) => ({ id: p.id, phone: formatPhone(p.phone), label: p.label })),
    botNumber: botNumber(),
  };
}

/** Numbers linked to the account and the bot's number to message. */
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }
    return NextResponse.json({ data: await settingsOf(session.user.id) });
  } catch {
    return NextResponse.json({ error: "Erro ao buscar WhatsApp" }, { status: 500 });
  }
}

/** Links a number to the account. */
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }
    const userId = session.user.id;

    const result = addSchema.safeParse(await request.json());
    if (!result.success) {
      return NextResponse.json({ error: "Número inválido" }, { status: 400 });
    }

    const phone = normalizePhone(result.data.phone);
    if (!isValidPhone(phone)) {
      return NextResponse.json(
        { error: "Informe o número com DDD, por exemplo (51) 99999-9999" },
        { status: 400 }
      );
    }
    const key = phoneKey(phone);

    const existing = await prisma.whatsappPhone.findUnique({ where: { key }, select: { userId: true } });
    if (existing) {
      return NextResponse.json(
        {
          error:
            existing.userId === userId
              ? "Esse número já está vinculado à sua conta"
              : "Esse número já está vinculado a outra conta",
        },
        { status: 409 }
      );
    }

    const count = await prisma.whatsappPhone.count({ where: { userId } });
    if (count >= MAX_PHONES) {
      return NextResponse.json(
        { error: `Limite de ${MAX_PHONES} números por conta` },
        { status: 400 }
      );
    }

    try {
      await prisma.whatsappPhone.create({
        data: { phone, key, label: result.data.label || null, userId },
      });
    } catch (error) {
      // linked by someone else between the check and the insert
      if ((error as { code?: string })?.code === "P2002") {
        return NextResponse.json({ error: "Esse número já está vinculado" }, { status: 409 });
      }
      throw error;
    }

    return NextResponse.json({ data: await settingsOf(userId) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Erro ao salvar número" }, { status: 500 });
  }
}

/** Unlinks one of the account's numbers (`?id=`). */
export async function DELETE(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }
    const userId = session.user.id;
    const id = request.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Número não informado" }, { status: 400 });
    }

    const deleted = await prisma.whatsappPhone.deleteMany({ where: { id, userId } });
    if (deleted.count === 0) {
      return NextResponse.json({ error: "Número não encontrado" }, { status: 404 });
    }
    return NextResponse.json({ data: await settingsOf(userId) });
  } catch {
    return NextResponse.json({ error: "Erro ao remover número" }, { status: 500 });
  }
}
