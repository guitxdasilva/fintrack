import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";
import { invalidateFinancialData, queryKeys } from "@/lib/query-keys";
import type { Transaction } from "@/types";

export interface WhatsappPhone {
  id: string;
  /** Formatted for display */
  phone: string;
  label: string | null;
}

export interface WhatsappSettings {
  phones: WhatsappPhone[];
  /** Number to send messages to, when configured */
  botNumber: string | null;
}

export interface WhatsappReview {
  /** `sender`: name or number of whoever sent it */
  transactions: (Transaction & { sender: string | null })[];
  messages: { id: string; text: string; createdAt: string; sender: string | null }[];
}

export function useWhatsappSettings() {
  return useQuery({
    queryKey: queryKeys.whatsappSettings,
    queryFn: () =>
      apiFetch<{ data: WhatsappSettings }>("/api/whatsapp/settings").then((r) => r.data),
  });
}

export function useAddWhatsappPhone() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { phone: string; label?: string }) =>
      apiFetch<{ data: WhatsappSettings }>("/api/whatsapp/settings", {
        method: "POST",
        body: payload,
      }).then((r) => r.data),
    onSuccess: (data) => queryClient.setQueryData(queryKeys.whatsappSettings, data),
  });
}

export function useRemoveWhatsappPhone() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ data: WhatsappSettings }>(
        `/api/whatsapp/settings?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      ).then((r) => r.data),
    onSuccess: (data) => queryClient.setQueryData(queryKeys.whatsappSettings, data),
  });
}

export function useWhatsappReview() {
  return useQuery({
    queryKey: queryKeys.whatsappReview,
    queryFn: () =>
      apiFetch<{ data: WhatsappReview }>("/api/whatsapp/review").then((r) => r.data),
  });
}

export function useApproveWhatsapp() {
  const queryClient = useQueryClient();
  return useMutation({
    /** Without ids, approves everything pending. */
    mutationFn: (ids?: string[]) =>
      apiFetch<{ data: { count: number } }>("/api/whatsapp/review", {
        method: "POST",
        body: { action: "approve", ids },
      }),
    onSuccess: () => invalidateFinancialData(queryClient),
  });
}

export function useDismissWhatsappMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (messageId: string) =>
      apiFetch("/api/whatsapp/review", {
        method: "POST",
        body: { action: "dismiss", messageId },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.whatsappReview }),
  });
}
