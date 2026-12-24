import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { formatDateOnlyUTC, isDateOnlyString, todayInBrazil } from "@/lib/dates";
import { withMuse } from "@/lib/muse/auth";
import { parsePeriod } from "@/lib/muse/period";
import { NOTE_MAX_LENGTH, monthKey, normalizeStart, weekKey } from "@/lib/notes";
import { listNotes, saveNote } from "@/lib/notes-data";

export const runtime = "nodejs";

/**
 * Notes about months and weeks ("dezembro: presentes de Natal").
 * GET with the usual period params (month=AAAA-MM default, period=week,
 * from/to): the notes of the months and weeks in it.
 */
export function GET(request: NextRequest) {
  return withMuse(request, async ({ userId }) => {
    const period = parsePeriod(request.nextUrl.searchParams, todayInBrazil());
    if ("error" in period) return NextResponse.json({ error: period.error }, { status: 400 });

    // Include the month and the week that contain the period's first day
    const first = formatDateOnlyUTC(period.start);
    const from = [monthKey(period.start.getUTCFullYear(), period.start.getUTCMonth()), weekKey(first)].sort()[0];
    const notes = await listNotes(userId, from, formatDateOnlyUTC(period.end));
    return NextResponse.json({ data: notes });
  });
}

const saveSchema = z
  .object({
    /** AAAA-MM */
    month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "month deve estar no formato AAAA-MM").optional(),
    /** Any day of the week, AAAA-MM-DD */
    week: z.string().refine(isDateOnlyString, "week deve estar no formato AAAA-MM-DD").optional(),
    text: z.string().max(NOTE_MAX_LENGTH, `Máximo de ${NOTE_MAX_LENGTH} caracteres`),
    /** Add to the existing note instead of replacing it */
    append: z.boolean().optional(),
  })
  .refine((v) => !!v.month !== !!v.week, "Informe month ou week (um dos dois)");

/** Writes the note of a month or a week: { month | week, text, append? }. Empty text removes it. */
export function PUT(request: NextRequest) {
  return withMuse(request, async ({ userId, author }) => {
    const parsed = saveSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return NextResponse.json({ error: `${issue.path.join(".") || "body"}: ${issue.message}` }, { status: 400 });
    }
    const { month, week, append } = parsed.data;
    const kind = month ? "MONTH" : "WEEK";
    const start = normalizeStart(kind, month ? `${month}-01` : week!)!;

    let text = parsed.data.text;
    if (append && text.trim()) {
      const [existing] = await listNotes(userId, start, start).then((n) => n.filter((x) => x.kind === kind));
      if (existing) text = `${existing.text}\n${text.trim()}`;
    }

    const note = await saveNote(userId, kind, start, text, author ?? "Muse");
    return NextResponse.json({ data: note ?? { kind, start, deleted: true } });
  });
}
