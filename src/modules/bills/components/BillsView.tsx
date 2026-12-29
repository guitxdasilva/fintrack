"use client";

import { useMemo } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { AlertTriangle, CalendarCheck, Check, CheckCircle2, ChevronRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import { Card, CardContent } from "@/common/components/ui/card";
import { EmptyState } from "@/common/components/ui/empty-state";
import { Skeleton } from "@/common/components/ui/skeleton";
import type { MonthValue } from "@/common/components/MonthNavigator";
import { errorMessage } from "@/lib/api-client";
import { billCheckpoints, type Bill } from "../domain/bills";
import { cn, formatCurrency } from "@/lib/utils";
import { usePayInvoice } from "@/modules/cards/hooks/useCards";
import { useSetTransactionsPaid } from "@/modules/transactions/hooks/useTransactions";
import { useBills } from "../hooks/useBills";

/** "yyyy-MM-dd" → local Date at noon (no timezone shift). */
export const billDate = (value: string) => new Date(`${value}T12:00:00`);

const todayKey = () => format(new Date(), "yyyy-MM-dd");

/** "vence hoje", "vence em 3 dias", "venceu há 2 dias" */
export function dueLabel(bill: Pick<Bill, "dueDate" | "paid">, today: string): string {
  if (bill.paid) return "Paga";
  const days = Math.round((billDate(bill.dueDate).getTime() - billDate(today).getTime()) / 86_400_000);
  if (days === 0) return "Vence hoje";
  if (days === 1) return "Vence amanhã";
  if (days > 1) return `Vence em ${days} dias`;
  return days === -1 ? "Venceu ontem" : `Venceu há ${-days} dias`;
}

function SummaryTile({ label, value, tone }: { label: string; value: number; tone?: "danger" | "success" }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p
        className={cn(
          "text-lg font-bold tabular-nums",
          tone === "danger" && "text-red-600 dark:text-red-400",
          tone === "success" && "text-emerald-600 dark:text-emerald-400"
        )}
      >
        {formatCurrency(value)}
      </p>
    </div>
  );
}

function BillRow({ bill, today, month }: { bill: Bill; today: string; month: MonthValue }) {
  const payInvoice = usePayInvoice();
  const setPaid = useSetTransactionsPaid();

  async function payCard() {
    try {
      const res = await payInvoice.mutateAsync({ cardId: bill.cardId!, ...month });
      toast.success(res.data.message);
    } catch (error) {
      toast.error(errorMessage(error, "Erro ao pagar fatura"));
    }
  }

  function toggleBill() {
    setPaid.mutate(new Map([[bill.transactionId!, !bill.paid]]), {
      onError: (error) => toast.error(errorMessage(error, "Erro ao atualizar")),
    });
  }

  const status = dueLabel(bill, today);

  return (
    <li className="flex items-center gap-3 rounded-lg px-2 py-2.5 sm:px-3 hover:bg-muted/50">
      {bill.kind === "bill" ? (
        <button
          type="button"
          onClick={toggleBill}
          disabled={setPaid.isPending}
          title={bill.paid ? "Desmarcar como paga" : "Marcar como paga"}
          aria-label={`${bill.paid ? "Desmarcar" : "Marcar"} ${bill.title} como paga`}
          aria-pressed={bill.paid}
          className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg"
          style={{ backgroundColor: `${bill.color ?? "#6366f1"}1f` }}
        >
          {bill.paid ? <Check className="h-5 w-5 text-emerald-600" /> : <span aria-hidden>{bill.icon}</span>}
        </button>
      ) : (
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-lg"
          aria-hidden
        >
          {bill.icon}
        </span>
      )}

      <div className="min-w-0 flex-1">
        <p className={cn("truncate text-sm font-medium", bill.paid && "text-muted-foreground line-through")}>
          {bill.title}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {bill.details}
          {bill.dueDayMissing && " · sem dia de vencimento"}
        </p>
      </div>

      <div className="shrink-0 text-right">
        <p className={cn("text-sm font-semibold tabular-nums", bill.paid && "text-muted-foreground")}>
          {formatCurrency(bill.paid ? bill.amount : bill.pending)}
        </p>
        <p
          className={cn(
            "text-xs",
            bill.paid
              ? "text-emerald-600 dark:text-emerald-400"
              : bill.overdue
                ? "text-red-600 dark:text-red-400"
                : "text-muted-foreground"
          )}
        >
          {status}
        </p>
      </div>

      {bill.kind === "invoice" && (
        <div className="flex shrink-0 items-center gap-1">
          {!bill.paid && (
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1.5"
              onClick={payCard}
              disabled={payInvoice.isPending}
              aria-label={`Pagar ${bill.title}`}
            >
              {payInvoice.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">Pagar</span>
            </Button>
          )}
          <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
            <Link href={`/transactions?view=cards&card=${bill.cardId}`} aria-label={`Ver ${bill.title}`}>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      )}
    </li>
  );
}

/**
 * The month's bills by due date: card invoices (on the card's due day) and
 * other bills, with how much has to be paid up to each date.
 */
export function BillsView({ month }: { month: MonthValue }) {
  const { data, isLoading } = useBills(month.month, month.year);
  const today = todayKey();
  const checkpoints = useMemo(() => billCheckpoints(data?.bills ?? []), [data]);
  const missingDueDay = (data?.bills ?? []).filter((b) => b.dueDayMissing);

  if (isLoading) {
    return (
      <div className="space-y-4 pt-4">
        <Skeleton className="h-20 rounded-lg" />
        <Skeleton className="h-64 rounded-lg" />
      </div>
    );
  }

  if (!data || data.bills.length === 0) {
    return (
      <Card className="mt-4">
        <CardContent>
          <EmptyState
            icon={CalendarCheck}
            title="Nenhuma conta neste mês"
            description="Faturas de cartão, contas fixas, boletos e lançamentos agendados aparecem aqui pela data de vencimento."
          />
        </CardContent>
      </Card>
    );
  }

  const { summary } = data;

  return (
    <div className="space-y-4 pt-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryTile label="Total do mês" value={summary.total} />
        <SummaryTile label="Pago" value={summary.paid} tone="success" />
        <SummaryTile label="A pagar" value={summary.pending} />
        <SummaryTile label="Atrasado" value={summary.overdue} tone={summary.overdue > 0 ? "danger" : undefined} />
      </div>

      {missingDueDay.length > 0 && (
        <div className="flex flex-col gap-2 rounded-lg border border-dashed p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 text-muted-foreground">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
            <span>
              Informe o dia de vencimento de{" "}
              <strong className="text-foreground">
                {missingDueDay.map((b) => b.title.replace(/^Fatura /, "")).join(", ")}
              </strong>{" "}
              para a fatura entrar na data certa. Por enquanto ela aparece no fim do mês.
            </span>
          </p>
          <Button asChild variant="outline" size="sm">
            <Link href="/cards">Editar cartões</Link>
          </Button>
        </div>
      )}

      <div className="space-y-3">
        {checkpoints.map((cp) => {
          const allPaid = cp.pending === 0;
          return (
            <Card key={cp.dueDate} className={cn(allPaid && "opacity-70")}>
              <CardContent className="p-2 sm:p-3">
                <div className="flex flex-wrap items-center justify-between gap-2 px-2 pb-1 pt-1 sm:px-3">
                  <div className="flex items-baseline gap-2">
                    <span className="text-base font-semibold capitalize">
                      {format(billDate(cp.dueDate), "dd/MM · EEEE", { locale: ptBR })}
                    </span>
                    {cp.dueDate === today && <Badge variant="secondary">Hoje</Badge>}
                  </div>
                  {allPaid ? (
                    <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Tudo pago</span>
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      Até este dia:{" "}
                      <strong className="text-sm text-foreground tabular-nums">{formatCurrency(cp.cumulative)}</strong>
                    </span>
                  )}
                </div>
                <ul>
                  {cp.bills.map((bill) => (
                    <BillRow key={bill.key} bill={bill} today={today} month={month} />
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <p className="text-xs text-muted-foreground">
        &quot;Até este dia&quot; soma tudo o que ainda falta pagar até a data, incluindo contas atrasadas. Gastos
        avulsos que já aconteceram (PIX, débito, dinheiro) não entram, só os agendados para depois de hoje.
      </p>
    </div>
  );
}
