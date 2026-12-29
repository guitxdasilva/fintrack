import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendVerificationEmail } from "@/modules/auth/server/email-verification";
import { getClientIp, rateLimit } from "@/lib/rate-limit";

const schema = z.object({ email: z.string().email("Email inválido") });

const MESSAGE = "Se houver uma conta aguardando confirmação, enviamos um novo link.";

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const email = parsed.data.email.toLowerCase();

  const byIp = rateLimit(`verify:ip:${getClientIp(request.headers)}`, 10, 60 * 60 * 1000);
  const byEmail = rateLimit(`verify:email:${email}`, 3, 60 * 60 * 1000);
  if (!byIp.success || !byEmail.success) {
    return NextResponse.json(
      { error: "Muitas solicitações. Tente novamente mais tarde." },
      { status: 429, headers: { "Retry-After": String(Math.max(byIp.retryAfter, byEmail.retryAfter)) } }
    );
  }

  try {
    const user = await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } } });
    // Same answer either way, so this can't be used to find accounts
    if (user && !user.emailVerified) await sendVerificationEmail(user);
    return NextResponse.json({ message: MESSAGE });
  } catch (error) {
    console.error("Error resending verification:", error);
    return NextResponse.json({ error: "Erro ao enviar o email" }, { status: 500 });
  }
}
