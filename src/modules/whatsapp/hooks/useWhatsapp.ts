import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";
import { invalidateFinancialData, queryKeys } from "@/lib/query-keys";
import type { Transaction } from "@/types";

export interface WhatsappSettings {
  /** Linked number, formatted, or null */
  phone: string | null;
  /** Number to send messages to, when configured */
  botNumber: string | null;
}

export interface WhatsappReview {
  transactions: Transaction[];
  messages: { id: string; text: string; createdAt: string }[];
}

export function useWhatsappSettings() {
  return useQuery({
    queryKey: queryKeys.whatsappSettings,
    queryFn: () =>
      apiFetch<{ data: WhatsappSettings }>("/api/whatsapp/settings").then((r) => r.data),
  });
}

export function useSaveWhatsappPhone() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (phone: string | null) =>
      apiFetch<{ data: WhatsappSettings }>("/api/whatsapp/settings", {
        method: "PUT",
        body: { phone },
      }).then((r) => r.data),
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
