import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/modules/auth/server/auth";
import { isDateOnlyString } from "@/lib/dates";
import { NOTE_MAX_LENGTH, normalizeStart } from "@/modules/notes/domain/notes";
import { addNote, listNotes } from "@/modules/notes/server/notes-data";

/** Comments of the periods starting between `from` and `to` (yyyy-MM-dd). */
export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const from = request.nextUrl.searchParams.get("from") ?? "";
  const to = request.nextUrl.searchParams.get("to") ?? "";
  if (!isDateOnlyString(from) || !isDateOnlyString(to) || from > to) {
    return NextResponse.json({ error: "Período inválido" }, { status: 400 });
  }
  return NextResponse.json({ data: await listNotes(session.user.id, from, to) });
}

const addSchema = z.object({
  kind: z.enum(["MONTH", "WEEK"]),
  /** Any day of the period */
  date: z.string(),
  text: z.string().trim().min(1, "Escreva o comentário").max(NOTE_MAX_LENGTH, `Máximo de ${NOTE_MAX_LENGTH} caracteres`),
});

/** Adds a comment to a month or a week. */
export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const parsed = addSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  const start = normalizeStart(parsed.data.kind, parsed.data.date);
  if (!start) return NextResponse.json({ error: "Data inválida" }, { status: 400 });

  const note = await addNote(session.user.id, parsed.data.kind, start, parsed.data.text, session.user.name ?? null);
  return NextResponse.json({ data: note }, { status: 201 });
}
