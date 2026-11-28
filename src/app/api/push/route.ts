import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { vapidPublicKey } from "@/lib/push/send";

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

    const devices = await prisma.pushDevice.findMany({
      where: { userId: session.user.id },
      select: { id: true, endpoint: true, label: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({ data: { publicKey: vapidPublicKey(), devices } });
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
