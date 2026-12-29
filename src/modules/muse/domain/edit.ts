import { z } from "zod";
import { isDateOnlyString } from "@/lib/dates";
import { SERIES_SCOPES, type SeriesScope } from "@/modules/transactions/domain/series";

const money = z.preprocess((value) => {
  if (typeof value !== "string") return value;
  const text = value.replace(/[R$\s]/g, "");
  return Number(text.includes(",") ? text.replace(/\./g, "").replace(",", ".") : text);
}, z.number().positive("amount deve ser maior que zero").max(10_000_000));

export const museEditSchema = z
  .object({
    category: z.string().trim().min(1).max(100).optional(),
    description: z.string().trim().min(1).max(200).optional(),
    amount: money.optional(),
    date: z.string().refine(isDateOnlyString, "date deve estar no formato AAAA-MM-DD").optional(),
    paid: z.boolean().optional(),
    /** Learn "this keyword → the new category" for future entries. */
    rule: z.string().trim().min(2).max(60).optional(),
    scope: z.enum(SERIES_SCOPES).optional(),
  })
  .refine((v) => Object.keys(v).some((k) => k !== "scope" && k !== "rule"), "Nada para alterar");

export type MuseEdit = z.infer<typeof museEditSchema>;

/**
 * Which rows of a series a change applies to when `scope` is not given: the
 * whole purchase for an installment purchase (a wrong category is wrong in
 * every installment), only this one otherwise. A date or an amount always
 * changes one row unless asked.
 */
export function defaultScope(
  row: { installmentGroupId: string | null; isFixed: boolean },
  edit: Pick<MuseEdit, "date" | "amount" | "paid">
): SeriesScope {
  if (!row.installmentGroupId || row.isFixed) return "this";
  if (edit.date !== undefined || edit.amount !== undefined || edit.paid !== undefined) return "this";
  return "all";
}
