import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";
import type { NoteKind, PeriodNoteData } from "@/lib/notes";

/** Notes of the periods starting between `from` and `to` (yyyy-MM-dd). */
export function useNotes(from: string, to: string) {
  return useQuery({
    queryKey: ["notes", from, to],
    queryFn: () =>
      apiFetch<{ data: PeriodNoteData[] }>(`/api/notes?from=${from}&to=${to}`).then((r) => r.data),
  });
}

export function useSaveNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { kind: NoteKind; date: string; text: string }) =>
      apiFetch<{ data: PeriodNoteData | null }>("/api/notes", { method: "PUT", body: input }).then((r) => r.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notes"] }),
  });
}

/** The note of one period among loaded notes. */
export function findNote(notes: PeriodNoteData[] | undefined, kind: NoteKind, start: string) {
  return notes?.find((n) => n.kind === kind && n.start === start) ?? null;
}
