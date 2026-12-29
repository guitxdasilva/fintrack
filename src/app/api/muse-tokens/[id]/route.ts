import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/modules/auth/server/auth";
import { prisma } from "@/lib/prisma";

/** Revokes a token: Muse calls with it stop working at once. */
export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { id } = await params;
  const { count } = await prisma.museToken.deleteMany({ where: { id, userId: session.user.id } });
  if (count === 0) return NextResponse.json({ error: "Token não encontrado" }, { status: 404 });
  return NextResponse.json({ data: { id } });
}
