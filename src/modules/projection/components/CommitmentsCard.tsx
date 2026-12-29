"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/common/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/common/components/ui/tabs";
import { cn, formatCurrency } from "@/lib/utils";
import type { Commitments, CommitmentSeries } from "../domain/commitments";
import type { ProjectionMonth } from "../domain/projection";
import { shortMonth } from "../lib/format";

type View = "installments" | "fixed";

function details(s: CommitmentSeries): string {
  const parts: string[] = [];
  if (s.cardName) parts.push(s.cardName);
  if (s.installments) {
    parts.push(`${s.installments.firstInWindow}/${s.installments.total}`);
    parts.push(`termina ${shortMonth(s.installments.endsAt)}`);
  } else {
    parts.push(s.type === "INCOME" ? "Receita fixa" : s.category?.name ?? "Despesa fixa");
  }
  return parts.join(" · ");
}

const stickyCell = "sticky left-0 z-10 bg-card";

/**
 * Each installment purchase and fixed item, month by month: what makes up
 * the committed part of every future month and when installments end.
 */
export function CommitmentsCard({
  months,
  commitments,
}: {
  months: ProjectionMonth[];
  commitments: Commitments;
}) {
  const installments = commitments.series.filter((s) => s.kind === "installments");
  const fixed = commitments.series.filter((s) => s.kind === "fixed");
  const [view, setView] = useState<View>(installments.length > 0 || fixed.length === 0 ? "installments" : "fixed");

  const rows = view === "installments" ? installments : fixed;
  const totals = months.map((_, i) =>
    rows.reduce((sum, s) => sum + (s.type === "INCOME" ? -s.amounts[i] : s.amounts[i]), 0)
  );
  const remaining = installments.reduce((sum, s) => sum + (s.installments?.remaining ?? 0), 0);
  const hasEnding = commitments.endingInstallments.some((v) => v > 0);

  return (
    <Card>
      <CardHeader className="space-y-3">
        <div>
          <CardTitle>Compromissos</CardTitle>
          <CardDescription>
            {view === "installments"
              ? `Cada compra parcelada mês a mês. Restam ${formatCurrency(remaining)} em parcelas.`
              : "Receitas e despesas fixas mês a mês"}
          </CardDescription>
        </div>
        <Tabs value={view} onValueChange={(v) => setView(v as View)}>
          <TabsList>
            <TabsTrigger value="installments">Parcelas ({installments.length})</TabsTrigger>
            <TabsTrigger value="fixed">Fixas ({fixed.length})</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent className="px-0 sm:px-6">
        {rows.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-muted-foreground sm:px-0">
            {view === "installments"
              ? "Nenhuma compra parcelada nos próximos meses."
              : "Nenhuma receita ou despesa fixa cadastrada. Marque como fixa ao lançar o salário, aluguel, assinaturas…"}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-0 text-sm">
              <thead>
                <tr className="text-xs text-muted-foreground">
                  <th className={cn(stickyCell, "min-w-44 border-b py-2 pl-4 pr-3 text-left font-medium sm:pl-0")}>
                    Item
                  </th>
                  {months.map((m, i) => (
                    <th
                      key={`${m.year}-${m.month}`}
                      className={cn(
                        "border-b px-3 py-2 text-right font-medium whitespace-nowrap",
                        i === 0 && "text-foreground"
                      )}
                    >
                      {shortMonth(m)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id} className="group">
                    <td className={cn(stickyCell, "border-b py-2 pl-4 pr-3 sm:pl-0")}>
                      <div className="flex items-center gap-2">
                        <span
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm"
                          style={{ backgroundColor: `${s.category?.color ?? "#6366f1"}1f` }}
                          aria-hidden
                        >
                          {s.category?.icon ?? "•"}
                        </span>
                        <div className="min-w-0">
                          <p className="max-w-40 truncate font-medium sm:max-w-56" title={s.description}>
                            {s.description}
                          </p>
                          <p className="max-w-40 truncate text-xs text-muted-foreground sm:max-w-56">{details(s)}</p>
                        </div>
                      </div>
                    </td>
                    {s.amounts.map((amount, i) => (
                      <td key={i} className="border-b px-3 py-2 text-right whitespace-nowrap tabular-nums">
                        {amount === 0 ? (
                          <span className="text-muted-foreground/50">—</span>
                        ) : (
                          <span className={s.type === "INCOME" ? "text-emerald-600 dark:text-emerald-400" : undefined}>
                            {s.type === "INCOME" ? "+" : ""}
                            {formatCurrency(amount)}
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="font-semibold">
                  <td className={cn(stickyCell, "py-2 pl-4 pr-3 sm:pl-0")}>
                    {view === "fixed" && fixed.some((s) => s.type === "INCOME") ? "Saldo das fixas" : "Total"}
                  </td>
                  {totals.map((total, i) => (
                    <td
                      key={i}
                      className={cn(
                        "px-3 py-2 text-right whitespace-nowrap tabular-nums",
                        total < 0 && "text-emerald-600 dark:text-emerald-400"
                      )}
                    >
                      {total < 0 ? `+${formatCurrency(-total)}` : formatCurrency(total)}
                    </td>
                  ))}
                </tr>
                {view === "installments" && hasEnding && (
                  <tr className="text-xs text-muted-foreground">
                    <td className={cn(stickyCell, "py-1 pl-4 pr-3 sm:pl-0")}>Libera no mês seguinte</td>
                    {commitments.endingInstallments.map((v, i) => (
                      <td key={i} className="px-3 py-1 text-right whitespace-nowrap tabular-nums">
                        {v > 0 ? (
                          <span className="font-medium text-emerald-600 dark:text-emerald-400">
                            +{formatCurrency(v)}
                          </span>
                        ) : (
                          ""
                        )}
                      </td>
                    ))}
                  </tr>
                )}
              </tfoot>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
