"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/common/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/common/components/ui/dialog";
import { Input } from "@/common/components/ui/input";
import { Label } from "@/common/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/common/components/ui/select";
import { useOpenSession } from "@/common/hooks/useOpenSession";
import { errorMessage } from "@/lib/api-client";
import { formatCurrency } from "@/lib/utils";
import { useSaveCategory } from "@/modules/categories/hooks/useCategories";
import type { BudgetSummary, Category } from "@/types";

interface BudgetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Budget being edited; null to add one to a category without it. */
  item: BudgetSummary | null;
  /** Expense categories that have no budget yet (choices when adding). */
  available: Category[];
}

/** "1.234,56", "1234,56" or "1234.56" → 1234.56 */
function parseAmount(value: string): number {
  const text = value.trim();
  const normalized = text.includes(",") ? text.replace(/\./g, "").replace(",", ".") : text;
  return Number(normalized);
}

function BudgetDialogContent({ onOpenChange, item, available }: Omit<BudgetDialogProps, "open">) {
  const save = useSaveCategory();
  const [categoryId, setCategoryId] = useState(item?.categoryId ?? available[0]?.id ?? "");
  const [amount, setAmount] = useState(item ? String(item.budget).replace(".", ",") : "");
  const [error, setError] = useState<string | null>(null);

  async function submit(budget: number | null, success: string) {
    try {
      await save.mutateAsync({ id: categoryId, payload: { budget } });
      toast.success(success);
      onOpenChange(false);
    } catch (e) {
      toast.error(errorMessage(e, "Erro ao salvar orçamento"));
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!categoryId) return setError("Escolha uma categoria");
    const value = parseAmount(amount);
    if (!Number.isFinite(value) || value <= 0) return setError("Informe um valor maior que zero");
    setError(null);
    submit(Math.round(value * 100) / 100, item ? "Orçamento atualizado" : "Orçamento criado");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>{item ? `Orçamento de ${item.categoryName}` : "Novo orçamento"}</DialogTitle>
        <DialogDescription>Limite mensal de gastos para a categoria.</DialogDescription>
      </DialogHeader>

      {!item && (
        <div className="space-y-2">
          <Label htmlFor="budget-category">Categoria</Label>
          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger id="budget-category" className="w-full">
              <SelectValue placeholder="Escolha uma categoria" />
            </SelectTrigger>
            <SelectContent>
              {available.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.icon || "📦"} {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="budget-amount">Valor mensal (R$)</Label>
        <Input
          id="budget-amount"
          inputMode="decimal"
          placeholder="Ex: 800,00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          autoFocus
        />
        {item && (
          <p className="text-xs text-muted-foreground">
            Gasto neste mês: {formatCurrency(item.spent)}
          </p>
        )}
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>

      <DialogFooter className="gap-2 sm:justify-between">
        {item ? (
          <Button
            type="button"
            variant="ghost"
            className="text-destructive hover:text-destructive"
            disabled={save.isPending}
            onClick={() => submit(null, "Orçamento removido")}
          >
            Remover orçamento
          </Button>
        ) : (
          <span className="hidden sm:block" />
        )}
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? "Salvando..." : "Salvar"}
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Add, change or remove a category's monthly budget. */
export function BudgetDialog({ open, ...props }: BudgetDialogProps) {
  const session = useOpenSession(open);
  return (
    <Dialog open={open} onOpenChange={props.onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <BudgetDialogContent key={session} {...props} />
      </DialogContent>
    </Dialog>
  );
}
