"use client";

import { useState } from "react";
import { format } from "date-fns";
import { CalendarDays, Loader2, MessageCircle, MessageSquareText, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/common/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/common/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/common/components/ui/select";
import { Skeleton } from "@/common/components/ui/skeleton";
import { errorMessage } from "@/lib/api-client";
import { monthKey, weekKey, weekLabel, weeksOfMonth, type NoteKind, type PeriodNoteData } from "@/lib/notes";
import { cn } from "@/lib/utils";
import { useAddNote, useNotes } from "../hooks/useNotes";
import { CommentItem, CommentText } from "./CommentItem";

const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

export const monthName = (month: number, year: number) => `${MONTHS[month]} ${year}`;

/** Pill toggle ("Todos | Mês | Semanas"). */
function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div className="grid rounded-full bg-muted p-1" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
            value === o.value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function EmptyComments({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-lg border border-dashed px-4 py-8 text-center">
      <MessageCircle className="mb-1 h-6 w-6 text-muted-foreground" />
      <p className="text-sm font-semibold">{title}</p>
      <p className="text-xs text-muted-foreground">{description}</p>
    </div>
  );
}

/** Week of the month to preselect: the current one when it is in the month, else the first. */
function defaultWeek(weeks: string[]): string {
  const current = weekKey(format(new Date(), "yyyy-MM-dd"));
  return weeks.includes(current) ? current : weeks[0];
}

/** Collapsed "+ Novo comentário" that opens a form: Mês or Semana (which one), and the text. */
function NewComment({
  month,
  year,
  weeks,
  monthOnly = false,
  compact = false,
}: {
  month: number;
  year: number;
  weeks: string[];
  monthOnly?: boolean;
  compact?: boolean;
}) {
  const add = useAddNote();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<NoteKind>("MONTH");
  const [week, setWeek] = useState(() => defaultWeek(weeks));
  const [text, setText] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) {
      toast.error("Escreva o comentário");
      return;
    }
    try {
      await add.mutateAsync({ kind, date: kind === "MONTH" ? monthKey(year, month) : week, text });
      setText("");
      setOpen(false);
      toast.success("Comentário adicionado");
    } catch (error) {
      toast.error(errorMessage(error, "Erro ao adicionar comentário"));
    }
  }

  if (!open) {
    return (
      <Button
        type="button"
        variant={compact ? "ghost" : "outline"}
        size={compact ? "sm" : "default"}
        className={cn(!compact && "w-full rounded-full", compact && "text-muted-foreground")}
        onClick={() => setOpen(true)}
      >
        <Plus className="mr-1.5 h-4 w-4" />
        {compact ? "Comentar" : "Novo comentário"}
      </Button>
    );
  }

  const fieldId = `new-comment-${year}-${month}`;

  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border p-3">
      {!monthOnly && (
        <>
          <div>
            <p className="text-sm font-semibold">Novo comentário</p>
            <p className="text-xs text-muted-foreground">Escolha a qual período esta observação pertence.</p>
          </div>
          <Segmented
            label="Período do comentário"
            value={kind}
            onChange={setKind}
            options={[
              { value: "MONTH", label: "Mês" },
              { value: "WEEK", label: "Semana" },
            ]}
          />
          {kind === "WEEK" && (
            <Select value={week} onValueChange={setWeek}>
              <SelectTrigger className="w-full" aria-label="Semana">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {weeks.map((w) => (
                  <SelectItem key={w} value={w}>
                    {weekLabel(w)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </>
      )}
      <CommentText id={fieldId} value={text} onChange={setText} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)} disabled={add.isPending}>
          Cancelar
        </Button>
        <Button type="submit" size="sm" disabled={add.isPending}>
          {add.isPending ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : <Plus className="mr-1.5 h-3.5 w-3.5" />}
          Adicionar comentário
        </Button>
      </div>
    </form>
  );
}

type Filter = "ALL" | "MONTH" | "WEEK";

/** Dashboard: the month's comments and its weeks', filtered by Todos / Mês / Semanas. */
export function MonthNotesCard({ month, year }: { month: number; year: number }) {
  const weeks = weeksOfMonth(year, month);
  const start = monthKey(year, month);
  const { data = [], isLoading } = useNotes(weeks[0], weeks[weeks.length - 1]);
  const [filter, setFilter] = useState<Filter>("ALL");

  const monthly = data.filter((n) => n.kind === "MONTH" && n.start === start);
  const weekly = weeks
    .map((w) => ({ week: w, notes: data.filter((n) => n.kind === "WEEK" && n.start === w) }))
    .filter((g) => g.notes.length > 0);

  const showMonth = filter !== "WEEK";
  const showWeeks = filter !== "MONTH";
  const title = monthName(month, year);

  return (
    <Card>
      <CardHeader className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <MessageSquareText className="h-5 w-5 text-muted-foreground" />
              Comentários
            </CardTitle>
            <CardDescription className="mt-1">Acompanhe as observações sobre seus gastos.</CardDescription>
          </div>
          <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-medium">{title}</span>
        </div>
        <Segmented
          label="Filtrar comentários"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "ALL", label: "Todos" },
            { value: "MONTH", label: "Mês" },
            { value: "WEEK", label: "Semanas" },
          ]}
        />
      </CardHeader>

      <CardContent className="space-y-4">
        {isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : (
          <>
            {showMonth &&
              (monthly.length > 0 ? (
                <div className="space-y-2">
                  {monthly.map((n) => (
                    <CommentItem key={n.id} note={n} title={title} badge />
                  ))}
                </div>
              ) : filter === "MONTH" ? (
                <EmptyComments
                  title="Nenhum comentário do mês"
                  description="Você ainda não registrou observações gerais para este mês."
                />
              ) : null)}

            {showWeeks &&
              (weekly.length > 0 ? (
                <div className="space-y-2">
                  {filter === "ALL" && (
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Comentários semanais
                    </p>
                  )}
                  {weekly.map((g) =>
                    g.notes.map((n) => <CommentItem key={n.id} note={n} title={weekLabel(g.week)} badge />)
                  )}
                </div>
              ) : filter === "WEEK" ? (
                <EmptyComments
                  title="Nenhum comentário semanal"
                  description="Você ainda não registrou observações para as semanas deste mês."
                />
              ) : null)}

            {filter === "ALL" && monthly.length === 0 && weekly.length === 0 && (
              <EmptyComments
                title="Nenhum comentário"
                description="Anote o que explica os gastos do mês ou de uma semana, como presentes de Natal."
              />
            )}

            <div className="border-t pt-4">
              <NewComment key={`${year}-${month}`} month={month} year={year} weeks={weeks} />
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function MonthCommentList({ notes }: { notes: PeriodNoteData[] }) {
  return (
    <div className="space-y-2">
      {notes.map((n) => (
        <CommentItem key={n.id} note={n} />
      ))}
    </div>
  );
}

/** Budget page: the month's comments, compact, with "Comentar". */
export function MonthNote({ month, year }: { month: number; year: number }) {
  const start = monthKey(year, month);
  const { data = [], isLoading } = useNotes(start, start);
  const notes = data.filter((n) => n.kind === "MONTH");

  if (isLoading) return <Skeleton className="h-10 w-full" />;
  return (
    <div className="space-y-2">
      <MonthCommentList notes={notes} />
      <NewComment key={start} month={month} year={year} weeks={weeksOfMonth(year, month)} monthOnly compact />
    </div>
  );
}

/** Projection: comments per projected month, for plans ("março: IPVA"). */
export function ProjectionNotesCard({ months }: { months: { month: number; year: number }[] }) {
  const keys = months.map((m) => monthKey(m.year, m.month));
  const { data = [], isLoading } = useNotes(keys[0], keys[keys.length - 1]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquareText className="h-5 w-5 text-muted-foreground" />
          Anotações dos meses
        </CardTitle>
        <CardDescription>Planos e lembretes de cada mês: IPVA, viagem, presentes…</CardDescription>
      </CardHeader>
      <CardContent className="divide-y">
        {isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : (
          months.map((m, i) => {
            const notes = data.filter((n) => n.kind === "MONTH" && n.start === keys[i]);
            return (
              <div key={keys[i]} className="space-y-2 py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    <CalendarDays className="h-4 w-4 text-muted-foreground" />
                    {monthName(m.month, m.year)}
                  </p>
                  {notes.length > 0 && (
                    <span className="text-xs text-muted-foreground">
                      {notes.length} {notes.length === 1 ? "comentário" : "comentários"}
                    </span>
                  )}
                </div>
                <MonthCommentList notes={notes} />
                <NewComment month={m.month} year={m.year} weeks={weeksOfMonth(m.year, m.month)} monthOnly compact />
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
