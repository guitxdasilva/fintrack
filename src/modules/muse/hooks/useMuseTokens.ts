import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";

export interface MuseTokenInfo {
  id: string;
  label: string;
  createdAt: string;
  lastUsedAt: string | null;
}

const KEY = ["muse", "tokens"] as const;

export function useMuseTokens() {
  return useQuery({
    queryKey: KEY,
    queryFn: () => apiFetch<{ data: MuseTokenInfo[] }>("/api/muse-tokens").then((r) => r.data),
  });
}

export function useCreateMuseToken() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (label: string) =>
      apiFetch<{ data: MuseTokenInfo & { token: string } }>("/api/muse-tokens", {
        method: "POST",
        body: { label },
      }).then((r) => r.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export function useRevokeMuseToken() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/muse-tokens/${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}
