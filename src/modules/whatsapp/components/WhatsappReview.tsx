"use client";

import { useState } from "react";
import { Check, MessageCircle, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/common/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/common/components/ui/dialog";
import { errorMessage } from "@/lib/api-client";
import { roundMoney } from "@/lib/money";
import { stripInstallmentSuffix } from "@/modules/transactions/domain/series";
import { formatCurrency, formatDate, truncateText } from "@/lib/utils";
import { useDeleteTransaction } from "@/modules/transactions/hooks/useTransactions";
import type { Transaction, TransactionType } from "@/types";
import {
  useApproveWhatsapp,
  useDismissWhatsappMessage,
  useWhatsappReview,
} from "../hooks/useWhatsapp";

function amountLabel(t: Transaction) {
  if (t.installments && t.currentInstallment && !t.isFixed) {
    return `${t.installments}x de ${formatCurrency(roundMoney(t.amount))}`;
  }
  return formatCurrency(t.amount);
}

function details(t: Transaction & { sender: string | null }) {
  const card = t.card ? `${t.cardType === "DEBIT" ? "Débito" : "Crédito"} ${t.card.name}` : null;
  return [
    formatDate(t.purchaseDate ?? t.date),
    `${t.category.icon ?? ""} ${t.category.name}`.trim(),
    card,
    t.sender && `por ${t.sender}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

interface Props {
  onEdit: (transaction: Transaction) => void;
  onNew: (type: TransactionType) => void;
}

/**
 * Banner on the transactions page for what arrived by message (Muse, WhatsApp) and was not
 * checked yet; opens a dialog to approve, edit or delete each item.
 */
export function WhatsappReview({ onEdit, onNew }: Props) {
  const { data } = useWhatsappReview();
  const [open, setOpen] = useState(false);
  const approve = useApproveWhatsapp();
  const dismiss = useDismissWhatsappMessage();
  const remove = useDeleteTransaction();

  const transactions = data?.transactions ?? [];
  const messages = data?.messages ?? [];
  const total = transactions.length + messages.length;
  if (total === 0) return null;

  const title = `${total} ${total > 1 ? "lançamentos" : "lançamento"} por mensagem para revisar`;

  async function run(action: () => Promise<unknown>, success: string, failure: string) {
    try {
      await action();
      toast.success(success);
    } catch (error) {
      toast.error(errorMessage(error, failure));
    }
  }

  const busy = approve.isPending || dismiss.isPending || remove.isPending;

  return (
    <>
      <div className="flex flex-col gap-3 rounded-lg border border-dashed border-green-500/40 bg-green-500/5 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />
          <p className="text-sm text-muted-foreground">
            <strong className="text-foreground">{title}</strong>. Confira se foram entendidos certo.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
          Revisar
        </Button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>
              Confirme os que estão certos, edite os que precisam de ajuste ou exclua.
            </DialogDescription>
          </DialogHeader>

          {transactions.length > 0 && (
            <ul className="divide-y">
              {transactions.map((t) => (
                <li
                  key={t.id}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {truncateText(stripInstallmentSuffix(t.description), 40)}{" "}
                      <span className={t.type === "INCOME" ? "text-emerald-600" : "text-red-600"}>
                        {t.type === "INCOME" ? "+" : "−"}
                        {amountLabel(t)}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">{details(t)}</p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Excluir"
                      disabled={busy}
                      onClick={() =>
                        run(
                          () => remove.mutateAsync({ id: t.id, scope: t.installmentGroupId ? "all" : "this" }),
                          "Lançamento excluído",
                          "Erro ao excluir"
                        )
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Editar"
                      onClick={() => {
                        setOpen(false);
                        onEdit(t);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      className="gap-1.5"
                      disabled={busy}
                      onClick={() => run(() => approve.mutateAsync([t.id]), "Lançamento confirmado", "Erro ao confirmar")}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Certo
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {messages.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Mensagens não entendidas</p>
              <ul className="divide-y rounded-lg border">
                {messages.map((m) => (
                  <li key={m.id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm italic wrap-break-word">“{m.text}”</p>
                      <p className="text-xs text-muted-foreground">{formatDate(m.createdAt)}{m.sender && ` · por ${m.sender}`}</p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={busy}
                        onClick={() => run(() => dismiss.mutateAsync(m.id), "Mensagem ignorada", "Erro ao ignorar")}
                      >
                        Ignorar
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        title="Abre um lançamento novo; depois ignore a mensagem"
                        onClick={() => {
                          setOpen(false);
                          onNew("EXPENSE");
                        }}
                      >
                        Lançar
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {transactions.length > 1 && (
            <div className="flex justify-end pt-2">
              <Button
                disabled={busy}
                onClick={() => run(() => approve.mutateAsync(undefined), "Todos confirmados", "Erro ao confirmar")}
              >
                <Check className="mr-2 h-4 w-4" />
                Todos estão certos
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
