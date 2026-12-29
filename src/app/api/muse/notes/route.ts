import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { formatDateOnlyUTC, isDateOnlyString, todayInBrazil } from "@/lib/dates";
import { withMuse } from "@/modules/muse/server/auth";
import { parsePeriod } from "@/modules/muse/domain/period";
import { NOTE_MAX_LENGTH, monthKey, normalizeStart, weekKey } from "@/modules/notes/domain/notes";
import { addNote, listNotes } from "@/modules/notes/server/notes-data";

export const runtime = "nodejs";

/**
 * Comments about months and weeks ("dezembro: presentes de Natal"); a period
 * may have several. GET with the usual period params (month=AAAA-MM default,
 * period=week, from/to): the comments of the months and weeks in it.
 */
export function GET(request: NextRequest) {
  return withMuse(request, async ({ userId }) => {
    const period = parsePeriod(request.nextUrl.searchParams, todayInBrazil());
    if ("error" in period) return NextResponse.json({ error: period.error }, { status: 400 });

    // Include the month and the week that contain the period's first day
    const first = formatDateOnlyUTC(period.start);
    const from = [monthKey(period.start.getUTCFullYear(), period.start.getUTCMonth()), weekKey(first)].sort()[0];
    return NextResponse.json({ data: await listNotes(userId, from, formatDateOnlyUTC(period.end)) });
  });
}

const addSchema = z
  .object({
    /** AAAA-MM */
    month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "month deve estar no formato AAAA-MM").optional(),
    /** Any day of the week, AAAA-MM-DD */
    week: z.string().refine(isDateOnlyString, "week deve estar no formato AAAA-MM-DD").optional(),
    text: z.string().trim().min(1, "text é obrigatório").max(NOTE_MAX_LENGTH, `Máximo de ${NOTE_MAX_LENGTH} caracteres`),
  })
  .refine((v) => !!v.month !== !!v.week, "Informe month ou week (um dos dois)");

/** Adds a comment to a month or a week: { month | week, text }. */
export function POST(request: NextRequest) {
  return withMuse(request, async ({ userId, author }) => {
    const parsed = addSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return NextResponse.json({ error: `${issue.path.join(".") || "body"}: ${issue.message}` }, { status: 400 });
    }
    const { month, week, text } = parsed.data;
    const kind = month ? "MONTH" : "WEEK";
    const start = normalizeStart(kind, month ? `${month}-01` : week!)!;
    const note = await addNote(userId, kind, start, text, author ?? "Muse");
    return NextResponse.json({ data: note }, { status: 201 });
  });
}

/** Older name of POST, kept for Muses configured with it. */
export const PUT = POST;
