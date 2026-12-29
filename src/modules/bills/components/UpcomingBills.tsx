"use client";

import { useMemo } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { AlertTriangle, CalendarClock, ChevronRight } from "lucide-react";
import { Button } from "@/common/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/common/components/ui/card";
import { Skeleton } from "@/common/components/ui/skeleton";
import { billCheckpoints } from "../domain/bills";
import { cn, formatCurrency } from "@/lib/utils";
import { useBills } from "../hooks/useBills";
import { billDate, dueLabel } from "./BillsView";

const SHOWN = 3;

/** Dashboard summary: how much to pay up to each of the next due dates. */
export function UpcomingBills({ month, year }: { month: number; year: number }) {
  const { data, isLoading } = useBills(month, year);
  const today = format(new Date(), "yyyy-MM-dd");

  const upcoming = useMemo(
    () => billCheckpoints((data?.bills ?? []).filter((b) => !b.paid)).slice(0, SHOWN),
    [data]
  );

  if (isLoading) return <Skeleton className="h-48 rounded-lg" />;
  if (!data || data.bills.length === 0) return null;

  const { summary } = data;

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-muted-foreground" />
            Próximos vencimentos
          </CardTitle>
          <CardDescription className="mt-1">
            Falta pagar {formatCurrency(summary.pending)} de {formatCurrency(summary.total)} no mês
          </CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm" className="shrink-0">
          <Link href="/transactions?view=bills">
            Ver tudo
            <ChevronRight className="h-4 w-4" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {summary.overdue > 0 && (
          <p className="flex items-center gap-2 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {formatCurrency(summary.overdue)} em contas atrasadas
          </p>
        )}

        {upcoming.length === 0 ? (
          <p className="text-sm text-emerald-600 dark:text-emerald-400">Todas as contas do mês estão pagas.</p>
        ) : (
          <ul className="divide-y">
            {upcoming.map((cp) => (
              <li key={cp.dueDate} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-medium">
                    Até {format(billDate(cp.dueDate), "dd/MM")}
                    <span
                      className={cn(
                        "ml-2 text-xs font-normal",
                        cp.bills.some((b) => b.overdue) ? "text-red-600 dark:text-red-400" : "text-muted-foreground"
                      )}
                    >
                      {dueLabel(cp.bills[0], today)}
                    </span>
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {cp.bills.map((b) => b.title).join(", ")}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-semibold tabular-nums">{formatCurrency(cp.cumulative)}</p>
                  <p className="text-xs text-muted-foreground tabular-nums">+{formatCurrency(cp.pending)} no dia</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
