import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";
import type { NoteKind, PeriodNoteData } from "../domain/notes";

/** Comments of the periods starting between `from` and `to` (yyyy-MM-dd). */
export function useNotes(from: string, to: string) {
  return useQuery({
    queryKey: ["notes", from, to],
    queryFn: () =>
      apiFetch<{ data: PeriodNoteData[] }>(`/api/notes?from=${from}&to=${to}`).then((r) => r.data),
  });
}

function useNotesMutation<T>(mutationFn: (input: T) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notes"] }),
  });
}

export const useAddNote = () =>
  useNotesMutation((input: { kind: NoteKind; date: string; text: string }) =>
    apiFetch("/api/notes", { method: "POST", body: input })
  );

export const useEditNote = () =>
  useNotesMutation(({ id, text }: { id: string; text: string }) =>
    apiFetch(`/api/notes/${id}`, { method: "PATCH", body: { text } })
  );

export const useDeleteNote = () =>
  useNotesMutation((id: string) => apiFetch(`/api/notes/${id}`, { method: "DELETE" }));
