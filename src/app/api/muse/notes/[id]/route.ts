import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { withMuse } from "@/modules/muse/server/auth";
import { NOTE_MAX_LENGTH } from "@/modules/notes/domain/notes";
import { deleteNote, updateNote } from "@/modules/notes/server/notes-data";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

const editSchema = z.object({
  text: z.string().trim().min(1, "text é obrigatório").max(NOTE_MAX_LENGTH, `Máximo de ${NOTE_MAX_LENGTH} caracteres`),
});

/** Changes a comment's text: { text }. */
export function PATCH(request: NextRequest, { params }: Params) {
  return withMuse(request, async ({ userId }) => {
    const parsed = editSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return NextResponse.json({ error: `${issue.path.join(".") || "body"}: ${issue.message}` }, { status: 400 });
    }
    const note = await updateNote(userId, (await params).id, parsed.data.text);
    if (!note) return NextResponse.json({ error: "Comentário não encontrado" }, { status: 404 });
    return NextResponse.json({ data: note });
  });
}

export function DELETE(request: NextRequest, { params }: Params) {
  return withMuse(request, async ({ userId }) => {
    if (!(await deleteNote(userId, (await params).id))) {
      return NextResponse.json({ error: "Comentário não encontrado" }, { status: 404 });
    }
    return NextResponse.json({ data: { deleted: true } });
  });
}
