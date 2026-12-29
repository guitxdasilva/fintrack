import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/modules/auth/server/auth";
import { NOTE_MAX_LENGTH } from "@/modules/notes/domain/notes";
import { deleteNote, updateNote } from "@/modules/notes/server/notes-data";

type Params = { params: Promise<{ id: string }> };

const editSchema = z.object({
  text: z.string().trim().min(1, "Escreva o comentário").max(NOTE_MAX_LENGTH, `Máximo de ${NOTE_MAX_LENGTH} caracteres`),
});

export async function PATCH(request: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const parsed = editSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const note = await updateNote(session.user.id, (await params).id, parsed.data.text);
  if (!note) return NextResponse.json({ error: "Comentário não encontrado" }, { status: 404 });
  return NextResponse.json({ data: note });
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  if (!(await deleteNote(session.user.id, (await params).id))) {
    return NextResponse.json({ error: "Comentário não encontrado" }, { status: 404 });
  }
  return NextResponse.json({ data: { deleted: true } });
}
