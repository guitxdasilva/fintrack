"use client";

import { useMemo, useState } from "react";
import { ArrowDownCircle, Check } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/common/components/ui/dialog";
import { Button } from "@/common/components/ui/button";
import { EmptyState } from "@/common/components/ui/empty-state";
import { SelectionBar } from "@/common/components/SelectionBar";
import { useSelection } from "@/common/hooks/useSelection";
import { errorMessage } from "@/lib/api-client";
import { formatCurrency } from "@/lib/utils";
import { useCardInvoices } from "@/modules/cards/hooks/useCards";
import { useSetTransactionsPaid } from "@/modules/transactions/hooks/useTransactions";
import type { Transaction } from "@/types";
import { groupByCard, togglePaidUpdates } from "../lib/month-transactions";
import { CardGroupRow } from "./month-transactions/CardGroupRow";
import { CardInvoiceDialog } from "./month-transactions/CardInvoiceDialog";
import { MonthTransactionRow } from "./month-transactions/MonthTransactionRow";

/** Which summary card was opened: each one lists only what it adds up. */
export type MonthFilter = "ALL" | "INCOME" | "EXPENSE" | "PAID" | "PENDING";

const FILTERS: Record<MonthFilter, { title: string; empty: string; match: (t: Transaction) => boolean }> = {
  ALL: { title: "Transações do mês", empty: "Nenhuma transação neste mês", match: () => true },
  INCOME: {
    title: "Receitas",
    empty: "Nenhuma receita neste mês",
    match: (t) => t.type === "INCOME" && !t.isRefund,
  },
  EXPENSE: {
    title: "Despesas",
    empty: "Nenhuma despesa neste mês",
    // Refunds lower spending, so they show here (with the card they came back to)
    match: (t) => t.type === "EXPENSE" || !!t.isRefund,
  },
  PAID: { title: "Pago", empty: "Nenhuma despesa paga ainda", match: (t) => t.type === "EXPENSE" && !!t.paid },
  PENDING: { title: "Pendente", empty: "Nada a pagar neste mês", match: (t) => t.type === "EXPENSE" && !t.paid },
};

interface MonthTransactionsDialogProps {
  filter: MonthFilter | null;
  /** The card's value, shown under the title. */
  total?: number;
  transactions: Transaction[];
  month: number;
  year: number;
  onClose: () => void;
}

export function MonthTransactionsDialog({
  filter,
  total,
  transactions,
  month,
  year,
  onClose,
}: MonthTransactionsDialogProps) {
  const config = filter ? FILTERS[filter] : null;

  return (
    <Dialog open={!!filter} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        {config && filter && (
          <>
            <DialogHeader>
              <DialogTitle>{config.title}</DialogTitle>
              {total !== undefined && <DialogDescription>{formatCurrency(total)} no mês</DialogDescription>}
            </DialogHeader>
            <MonthTransactionsList
              key={filter}
              filter={filter}
              transactions={transactions}
              month={month}
              year={year}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function MonthTransactionsList({
  filter,
  transactions: all,
  month,
  year,
}: {
  filter: MonthFilter;
  transactions: Transaction[];
  month: number;
  year: number;
}) {
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const selection = useSelection();
  const setPaid = useSetTransactionsPaid();
  const config = FILTERS[filter];

  const transactions = useMemo(() => all.filter(config.match), [all, config]);
  const { individualItems, cardGroups } = useMemo(() => groupByCard(transactions), [transactions]);

  // The whole invoice only matches when nothing was filtered out of it
  const wholeInvoices = filter === "ALL" || filter === "EXPENSE";
  const closingDayCardIds = useMemo(
    () => (wholeInvoices ? cardGroups.filter((g) => g.hasClosingDay).map((g) => g.cardId) : []),
    [cardGroups, wholeInvoices]
  );
  const { invoices, isLoading: invoicesLoading } = useCardInvoices(closingDayCardIds, month, year);

  const selectedCard = cardGroups.find((g) => g.cardId === selectedCardId) ?? null;

  async function handleConfirmPaid() {
    const updates = togglePaidUpdates(selection.selected, all);
    selection.clear();
    try {
      await setPaid.mutateAsync(updates);
      toast.success(`${updates.size} transação(ões) atualizada(s)`);
    } catch (error) {
      toast.error(errorMessage(error, "Erro ao atualizar transações"));
    }
  }

  if (individualItems.length === 0 && cardGroups.length === 0) {
    return <EmptyState icon={ArrowDownCircle} title="Sem movimentações" description={config.empty} compact />;
  }

  return (
    <div className="space-y-2">
      {cardGroups.map((group) => (
        <CardGroupRow
          key={`card-${group.cardId}`}
          group={group}
          invoice={invoices.get(group.cardId)}
          invoiceLoading={invoicesLoading}
          onClick={() => setSelectedCardId(group.cardId)}
        />
      ))}

      {individualItems.map((t) => (
        <MonthTransactionRow
          key={t.id}
          transaction={t}
          selected={selection.selected.has(t.id)}
          onToggle={selection.toggle}
          variant="list"
        />
      ))}

      <SelectionBar
        count={selection.selected.size}
        onCancel={selection.clear}
        disabled={setPaid.isPending}
        className="pt-3 pb-1"
      >
        <Button size="sm" onClick={handleConfirmPaid} disabled={setPaid.isPending} className="gap-1.5">
          <Check className="h-3.5 w-3.5" />
          Confirmar
        </Button>
      </SelectionBar>

      <CardInvoiceDialog
        group={selectedCard}
        month={month}
        year={year}
        onClose={() => setSelectedCardId(null)}
      />
    </div>
  );
}
