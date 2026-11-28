import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatPhone, isValidPhone, normalizePhone, phoneKey } from "@/lib/whatsapp/phone";

const settingsSchema = z.object({
  /** null unlinks the number */
  phone: z.string().max(30).nullable(),
});

function botNumber(): string | null {
  return process.env.WHATSAPP_DISPLAY_NUMBER || null;
}

/** The user's linked WhatsApp number and the bot's number to message. */
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { whatsappPhone: true },
    });

    return NextResponse.json({
      data: {
        phone: user?.whatsappPhone ? formatPhone(user.whatsappPhone) : null,
        botNumber: botNumber(),
      },
    });
  } catch {
    return NextResponse.json({ error: "Erro ao buscar WhatsApp" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const result = settingsSchema.safeParse(await request.json());
    if (!result.success) {
      return NextResponse.json({ error: "Número inválido" }, { status: 400 });
    }

    let phone: string | null = null;
    if (result.data.phone !== null) {
      phone = normalizePhone(result.data.phone);
      if (!isValidPhone(phone)) {
        return NextResponse.json(
          { error: "Informe o número com DDD, por exemplo (51) 99999-9999" },
          { status: 400 }
        );
      }
    }

    try {
      await prisma.user.update({
        where: { id: session.user.id },
        data: { whatsappPhone: phone, whatsappKey: phone ? phoneKey(phone) : null },
      });
    } catch (error) {
      if ((error as { code?: string })?.code === "P2002") {
        return NextResponse.json(
          { error: "Esse número já está vinculado a outra conta" },
          { status: 409 }
        );
      }
      throw error;
    }

    return NextResponse.json({
      data: { phone: phone ? formatPhone(phone) : null, botNumber: botNumber() },
    });
  } catch {
    return NextResponse.json({ error: "Erro ao salvar WhatsApp" }, { status: 500 });
  }
}
