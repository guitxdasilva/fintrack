import { prisma } from "@/lib/prisma";
import { formatDateOnlyUTC, parseDateOnly } from "@/lib/dates";
import { NOTE_MAX_LENGTH, type NoteKind, type PeriodNoteData } from "../domain/notes";

const present = (n: {
  id: string;
  kind: string;
  periodStart: Date;
  text: string;
  author: string | null;
  createdAt: Date;
  updatedAt: Date;
}): PeriodNoteData => ({
  id: n.id,
  kind: n.kind as NoteKind,
  start: formatDateOnlyUTC(n.periodStart),
  text: n.text,
  author: n.author,
  createdAt: n.createdAt.toISOString(),
  updatedAt: n.updatedAt.toISOString(),
});

const clean = (text: string) => text.trim().slice(0, NOTE_MAX_LENGTH);

/**
 * Comments of the periods starting between `from` and `to` ("yyyy-MM-dd",
 * inclusive): by period, the newest first within each.
 */
export async function listNotes(userId: string, from: string, to: string): Promise<PeriodNoteData[]> {
  const notes = await prisma.periodNote.findMany({
    where: { userId, periodStart: { gte: parseDateOnly(from), lte: parseDateOnly(to) } },
    orderBy: [{ periodStart: "asc" }, { createdAt: "desc" }],
  });
  return notes.map(present);
}

/** Adds a comment; `start` must already be normalized (day 1 or Monday). Null for an empty text. */
export async function addNote(
  userId: string,
  kind: NoteKind,
  start: string,
  text: string,
  author: string | null
): Promise<PeriodNoteData | null> {
  const value = clean(text);
  if (!value) return null;
  const note = await prisma.periodNote.create({
    data: { userId, kind, periodStart: parseDateOnly(start), text: value, author },
  });
  return present(note);
}

/** Changes a comment's text (keeps its author). Null if it is not the user's or the text is empty. */
export async function updateNote(userId: string, id: string, text: string): Promise<PeriodNoteData | null> {
  const value = clean(text);
  if (!value) return null;
  const { count } = await prisma.periodNote.updateMany({ where: { id, userId }, data: { text: value } });
  if (count === 0) return null;
  return present(await prisma.periodNote.findUniqueOrThrow({ where: { id } }));
}

export async function deleteNote(userId: string, id: string): Promise<boolean> {
  const { count } = await prisma.periodNote.deleteMany({ where: { id, userId } });
  return count > 0;
}
