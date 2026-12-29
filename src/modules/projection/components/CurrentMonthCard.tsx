import { CheckCircle2, Clock } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/common/components/ui/card";
import { cn, formatCurrency } from "@/lib/utils";
import type { Commitments } from "../domain/commitments";
import type { ProjectionMonth } from "../domain/projection";
import { longMonth, totalIncome } from "../lib/format";

const PARTS = [
  { key: "fixed", label: "Fixas", color: "#6366f1" },
  { key: "installments", label: "Parcelas", color: "#f59e0b" },
  { key: "variable", label: "Variáveis lançadas", color: "#0ea5e9" },
  { key: "estimated", label: "Variáveis previstas", color: "#94a3b8" },
] as const;

/**
 * How the current month stands: where the income goes (fixed, installments,
 * variable so far, variable still expected), what is left, and the bills
 * already paid vs still to pay.
 */
export function CurrentMonthCard({
  month,
  current,
}: {
  month: ProjectionMonth;
  current: Commitments["current"];
}) {
  const income = totalIncome(month);
  const spent = PARTS.reduce((sum, p) => sum + month.expense[p.key], 0);
  const scale = Math.max(income, spent, 1);
  const left = month.net;
  const toPay = current.paidExpense + current.pendingExpense;
  const paidPct = toPay > 0 ? Math.round((current.paidExpense / toPay) * 100) : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Este mês · {longMonth(month)}</CardTitle>
        <CardDescription>Para onde vai a receita do mês e o que ainda falta pagar</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-muted-foreground">Receitas</p>
            <p className="text-xl font-bold tabular-nums">
              {month.income.committed === 0 && month.income.estimated > 0 && "~"}
              {formatCurrency(income)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Despesas previstas</p>
            <p className="text-xl font-bold tabular-nums">{formatCurrency(spent)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">{left >= 0 ? "Deve sobrar" : "Deve faltar"}</p>
            <p
              className={cn(
                "text-xl font-bold tabular-nums",
                left >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
              )}
            >
              {formatCurrency(Math.abs(left))}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <div
            className="flex h-4 w-full overflow-hidden rounded-full bg-muted"
            role="img"
            aria-label="Divisão das despesas do mês em relação às receitas"
          >
            {PARTS.map((p) =>
              month.expense[p.key] > 0 ? (
                <div
                  key={p.key}
                  className="h-full"
                  style={{ width: `${(month.expense[p.key] / scale) * 100}%`, backgroundColor: p.color }}
                />
              ) : null
            )}
            {left > 0 && (
              <div className="h-full bg-emerald-500/70" style={{ width: `${(left / scale) * 100}%` }} />
            )}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
            {PARTS.map((p) => (
              <span key={p.key} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: p.color }} />
                <span className="text-muted-foreground">{p.label}</span>
                <span className="font-medium tabular-nums">{formatCurrency(month.expense[p.key])}</span>
              </span>
            ))}
            {left > 0 && (
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500/70" />
                <span className="text-muted-foreground">Sobra</span>
                <span className="font-medium tabular-nums">{formatCurrency(left)}</span>
              </span>
            )}
          </div>
        </div>

        {toPay > 0 && (
          <div className="space-y-2 rounded-lg border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Pago <strong className="tabular-nums">{formatCurrency(current.paidExpense)}</strong>
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-amber-500" />
                A pagar <strong className="tabular-nums">{formatCurrency(current.pendingExpense)}</strong>
                <span className="text-muted-foreground">
                  ({current.pendingCount} {current.pendingCount === 1 ? "lançamento" : "lançamentos"})
                </span>
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-emerald-500" style={{ width: `${paidPct}%` }} />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
