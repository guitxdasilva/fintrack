import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-keys";
import type { Bill, BillsSummary } from "../domain/bills";

export function useBills(month: number, year: number) {
  return useQuery({
    queryKey: queryKeys.bills(month, year),
    queryFn: () =>
      apiFetch<{ data: { bills: Bill[]; summary: BillsSummary } }>(
        `/api/bills?month=${month}&year=${year}`
      ).then((r) => r.data),
    placeholderData: keepPreviousData,
  });
}
