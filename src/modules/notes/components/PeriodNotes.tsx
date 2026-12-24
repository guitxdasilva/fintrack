"use client";

import { useState } from "react";
import { ChevronDown, MessageSquareText } from "lucide-react";
import { Button } from "@/common/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/common/components/ui/card";
import { Skeleton } from "@/common/components/ui/skeleton";
import { monthKey, weekLabel, weeksOfMonth } from "@/lib/notes";
import { findNote, useNotes } from "../hooks/useNotes";
import { NoteEditor } from "./NoteEditor";

const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

export const monthName = (month: number, year: number) => `${MONTHS[month]} ${year}`;

/** Dashboard: the month's note and one per week of the month. */
export function MonthNotesCard({ month, year }: { month: number; year: number }) {
  const weeks = weeksOfMonth(year, month);
  const { data, isLoading } = useNotes(weeks[0] < monthKey(year, month) ? weeks[0] : monthKey(year, month), weeks[weeks.length - 1]);
  const weekNotes = weeks.filter((w) => findNote(data, "WEEK", w));
  const [showWeeks, setShowWeeks] = useState(false);
  const open = showWeeks || weekNotes.length > 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquareText className="h-5 w-5 text-muted-foreground" />
          Comentários
        </CardTitle>
        <CardDescription>Anote o que explica os números do mês e de cada semana</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? (
          <Skeleton className="h-16 w-full" />
        ) : (
          <>
            <NoteEditor
              kind="MONTH"
              start={monthKey(year, month)}
              note={findNote(data, "MONTH", monthKey(year, month))}
              label={monthName(month, year)}
            />
            {open ? (
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">Semanas</p>
                {weeks.map((w) => (
                  <NoteEditor
                    key={w}
                    kind="WEEK"
                    start={w}
                    note={findNote(data, "WEEK", w)}
                    label={`Semana ${weekLabel(w)}`}
                    placeholder="Ex.: viagem de fim de semana"
                  />
                ))}
              </div>
            ) : (
              <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => setShowWeeks(true)}>
                <ChevronDown className="mr-1 h-4 w-4" />
                Comentar uma semana
              </Button>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

/** One month's note, for pages that show a single month (budget). */
export function MonthNote({ month, year, className }: { month: number; year: number; className?: string }) {
  const start = monthKey(year, month);
  const { data, isLoading } = useNotes(start, start);
  if (isLoading) return <Skeleton className="h-10 w-full" />;
  return (
    <NoteEditor
      kind="MONTH"
      start={start}
      note={findNote(data, "MONTH", start)}
      label={monthName(month, year)}
      className={className}
    />
  );
}

/** Projection: a note per projected month, for plans ("março: IPVA"). */
export function ProjectionNotesCard({ months }: { months: { month: number; year: number }[] }) {
  const keys = months.map((m) => monthKey(m.year, m.month));
  const { data, isLoading } = useNotes(keys[0], keys[keys.length - 1]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquareText className="h-5 w-5 text-muted-foreground" />
          Anotações dos meses
        </CardTitle>
        <CardDescription>Planos e lembretes de cada mês: IPVA, viagem, presentes…</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : (
          months.map((m, i) => (
            <NoteEditor
              key={keys[i]}
              kind="MONTH"
              start={keys[i]}
              note={findNote(data, "MONTH", keys[i])}
              label={monthName(m.month, m.year)}
              placeholder="Ex.: IPVA e matrícula da escola"
            />
          ))
        )}
      </CardContent>
    </Card>
  );
}
