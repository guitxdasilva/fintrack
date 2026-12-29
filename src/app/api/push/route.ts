import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/modules/auth/server/auth";
import { prisma } from "@/lib/prisma";
import { vapidPublicKey } from "@/modules/notifications/server/send";
import { formatPhone } from "@/modules/whatsapp/domain/phone";

const subscribeSchema = z.object({
  subscription: z.object({
    endpoint: z.string().url().max(2000),
    keys: z.object({ p256dh: z.string().min(1).max(500), auth: z.string().min(1).max(500) }),
  }),
  label: z.string().max(60).optional(),
});

/** Public key for subscribing, and the account's devices. */
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const [devices, phones] = await Promise.all([
      prisma.pushDevice.findMany({
        where: { userId: session.user.id },
        select: {
          id: true,
          endpoint: true,
          label: true,
          createdAt: true,
          notifyBudget: true,
          notifyWeekly: true,
          notifyWhatsapp: true,
          whatsappPhoneId: true,
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.whatsappPhone.findMany({
        where: { userId: session.user.id },
        select: { id: true, label: true, phone: true },
        orderBy: { createdAt: "asc" },
      }),
    ]);

    return NextResponse.json({
      data: {
        publicKey: vapidPublicKey(),
        devices,
        // People who can own a device (for WhatsApp confirmations)
        people: phones.map((p) => ({ id: p.id, name: p.label || formatPhone(p.phone) })),
      },
    });
  } catch {
    return NextResponse.json({ error: "Erro ao buscar notificações" }, { status: 500 });
  }
}

/** Saves this browser's push subscription. */
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const result = subscribeSchema.safeParse(await request.json());
    if (!result.success) {
      return NextResponse.json({ error: "Inscrição inválida" }, { status: 400 });
    }

    const { subscription, label } = result.data;
    // A device that logs into another account moves to it
    await prisma.pushDevice.upsert({
      where: { endpoint: subscription.endpoint },
      create: {
        endpoint: subscription.endpoint,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
        label: label || null,
        userId: session.user.id,
      },
      update: {
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
        label: label || null,
        userId: session.user.id,
      },
    });

    return NextResponse.json({ message: "Notificações ativadas" }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Erro ao ativar notificações" }, { status: 500 });
  }
}

const preferencesSchema = z.object({
  id: z.string().min(1),
  /** WhatsApp number of the person who uses the device; null for nobody */
  whatsappPhoneId: z.string().min(1).nullable().optional(),
  notifyBudget: z.boolean().optional(),
  notifyWeekly: z.boolean().optional(),
  notifyWhatsapp: z.boolean().optional(),
});

/** Updates what a device receives and whose it is. */
export async function PATCH(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }
    const userId = session.user.id;

    const result = preferencesSchema.safeParse(await request.json());
    if (!result.success) {
      return NextResponse.json({ error: "Preferências inválidas" }, { status: 400 });
    }
    const { id, ...changes } = result.data;

    if (changes.whatsappPhoneId) {
      const phone = await prisma.whatsappPhone.findFirst({
        where: { id: changes.whatsappPhoneId, userId },
        select: { id: true },
      });
      if (!phone) {
        return NextResponse.json({ error: "Número não encontrado" }, { status: 404 });
      }
    }

    const updated = await prisma.pushDevice.updateMany({ where: { id, userId }, data: changes });
    if (updated.count === 0) {
      return NextResponse.json({ error: "Aparelho não encontrado" }, { status: 404 });
    }
    return NextResponse.json({ message: "Preferências salvas" });
  } catch {
    return NextResponse.json({ error: "Erro ao salvar preferências" }, { status: 500 });
  }
}

/** Removes a device: `?id=` (from the list) or `?endpoint=` (this browser). */
export async function DELETE(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const params = request.nextUrl.searchParams;
    const id = params.get("id");
    const endpoint = params.get("endpoint");
    if (!id && !endpoint) {
      return NextResponse.json({ error: "Dispositivo não informado" }, { status: 400 });
    }

    await prisma.pushDevice.deleteMany({
      where: { userId: session.user.id, ...(id ? { id } : { endpoint: endpoint! }) },
    });
    return NextResponse.json({ message: "Notificações desativadas" });
  } catch {
    return NextResponse.json({ error: "Erro ao desativar notificações" }, { status: 500 });
  }
}
