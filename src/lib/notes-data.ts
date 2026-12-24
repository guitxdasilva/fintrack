import { prisma } from "./prisma";
import { formatDateOnlyUTC, parseDateOnly } from "./dates";
import { NOTE_MAX_LENGTH, type NoteKind, type PeriodNoteData } from "./notes";

const present = (n: {
  kind: string;
  periodStart: Date;
  text: string;
  updatedBy: string | null;
  updatedAt: Date;
}): PeriodNoteData => ({
  kind: n.kind as NoteKind,
  start: formatDateOnlyUTC(n.periodStart),
  text: n.text,
  updatedBy: n.updatedBy,
  updatedAt: n.updatedAt.toISOString(),
});

/** Notes whose period starts between `from` and `to` ("yyyy-MM-dd", inclusive). */
export async function listNotes(userId: string, from: string, to: string): Promise<PeriodNoteData[]> {
  const notes = await prisma.periodNote.findMany({
    where: { userId, periodStart: { gte: parseDateOnly(from), lte: parseDateOnly(to) } },
    orderBy: [{ periodStart: "asc" }, { kind: "asc" }],
  });
  return notes.map(present);
}

/**
 * Writes the period's note; an empty text deletes it. `start` must already be
 * normalized (day 1 or Monday). Returns the note, or null once deleted.
 */
export async function saveNote(
  userId: string,
  kind: NoteKind,
  start: string,
  text: string,
  updatedBy: string | null
): Promise<PeriodNoteData | null> {
  const periodStart = parseDateOnly(start);
  const clean = text.trim().slice(0, NOTE_MAX_LENGTH);
  const where = { userId_kind_periodStart: { userId, kind, periodStart } };

  if (!clean) {
    await prisma.periodNote.deleteMany({ where: { userId, kind, periodStart } });
    return null;
  }
  const note = await prisma.periodNote.upsert({
    where,
    create: { userId, kind, periodStart, text: clean, updatedBy },
    update: { text: clean, updatedBy },
  });
  return present(note);
}
