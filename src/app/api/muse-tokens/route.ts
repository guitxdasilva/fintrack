import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/modules/auth/server/auth";
import { prisma } from "@/lib/prisma";
import { hashMuseToken, newMuseToken } from "@/modules/muse/server/auth";

const MAX_TOKENS = 5;

/** The account's Muse tokens (never the tokens themselves). */
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const tokens = await prisma.museToken.findMany({
    where: { userId: session.user.id },
    select: { id: true, label: true, createdAt: true, lastUsedAt: true },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ data: tokens });
}

const createSchema = z.object({
  label: z.string().trim().min(1, "Informe de quem é o token").max(40, "Nome muito longo"),
});

/** Creates a token for a person. The token is returned only here. */
export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const userId = session.user.id;

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const count = await prisma.museToken.count({ where: { userId } });
  if (count >= MAX_TOKENS) {
    return NextResponse.json({ error: `Limite de ${MAX_TOKENS} tokens. Revogue um para criar outro.` }, { status: 400 });
  }

  const token = newMuseToken();
  const created = await prisma.museToken.create({
    data: { userId, label: parsed.data.label, tokenHash: hashMuseToken(token) },
    select: { id: true, label: true, createdAt: true, lastUsedAt: true },
  });
  return NextResponse.json({ data: { ...created, token } }, { status: 201 });
}
