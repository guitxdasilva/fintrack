import { NextResponse } from "next/server";
import { auth } from "@/modules/auth/server/auth";
import { rateLimit } from "@/lib/rate-limit";
import { sendPush } from "@/modules/notifications/server/send";

/** Sends a test notification to every device of the account. */
export async function POST() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }
    if (!rateLimit(`push-test:${session.user.id}`, 5, 60_000).success) {
      return NextResponse.json({ error: "Aguarde um pouco para testar de novo" }, { status: 429 });
    }

    const sent = await sendPush(session.user.id, {
      title: "🔔 Notificações do Finplanix ativadas",
      body: "Você vai receber aqui os alertas de orçamento e o resumo da semana.",
      url: "/budget",
      tag: "test",
    }, { kind: "test" });

    if (sent === 0) {
      return NextResponse.json({ error: "Nenhum dispositivo recebeu. Ative as notificações de novo." }, { status: 400 });
    }
    return NextResponse.json({ data: { sent } });
  } catch {
    return NextResponse.json({ error: "Erro ao enviar teste" }, { status: 500 });
  }
}
