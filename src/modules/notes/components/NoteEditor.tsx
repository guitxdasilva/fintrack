"use client";

import { useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Loader2, MessageSquareText, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/common/components/ui/button";
import { errorMessage } from "@/lib/api-client";
import { NOTE_MAX_LENGTH, type NoteKind, type PeriodNoteData } from "@/lib/notes";
import { cn } from "@/lib/utils";
import { useSaveNote } from "../hooks/useNotes";

interface NoteEditorProps {
  kind: NoteKind;
  /** Period start, "yyyy-MM-dd" */
  start: string;
  note: PeriodNoteData | null;
  /** "Dezembro", "01/12 a 07/12" */
  label: string;
  placeholder?: string;
  className?: string;
}

/**
 * The note of a month or a week: shown as text with who wrote it, edited in
 * place. Saving an empty text removes it.
 */
export function NoteEditor({ kind, start, note, label, placeholder, className }: NoteEditorProps) {
  const save = useSaveNote();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");

  function startEditing() {
    setText(note?.text ?? "");
    setEditing(true);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await save.mutateAsync({ kind, date: start, text });
      setEditing(false);
      toast.success(text.trim() ? "Comentário salvo" : "Comentário removido");
    } catch (error) {
      toast.error(errorMessage(error, "Erro ao salvar comentário"));
    }
  }

  if (editing) {
    return (
      <form onSubmit={submit} className={cn("space-y-2", className)}>
        <label className="text-xs font-medium text-muted-foreground" htmlFor={`note-${kind}-${start}`}>
          {label}
        </label>
        <textarea
          id={`note-${kind}-${start}`}
          className="min-h-20 w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
          placeholder={placeholder ?? "Ex.: gastamos mais com presentes por causa do Natal"}
          maxLength={NOTE_MAX_LENGTH}
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoFocus
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">
            {text.length}/{NOTE_MAX_LENGTH}
          </span>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(false)} disabled={save.isPending}>
              Cancelar
            </Button>
            <Button type="submit" size="sm" disabled={save.isPending}>
              {save.isPending && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />}
              Salvar
            </Button>
          </div>
        </div>
      </form>
    );
  }

  if (!note) {
    return (
      <button
        type="button"
        onClick={startEditing}
        className={cn(
          "flex w-full items-center gap-2 rounded-md border border-dashed px-3 py-2 text-left text-sm text-muted-foreground transition-colors hover:bg-muted/50",
          className
        )}
      >
        <Plus className="h-4 w-4 shrink-0" />
        <span>
          Comentar <span className="text-foreground">{label}</span>
        </span>
      </button>
    );
  }

  return (
    <div className={cn("group flex items-start gap-2 rounded-md bg-muted/40 px-3 py-2", className)}>
      <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="whitespace-pre-line break-words text-sm">{note.text}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {note.updatedBy ? `${note.updatedBy} · ` : ""}
          {format(new Date(note.updatedAt), "dd/MM 'às' HH:mm", { locale: ptBR })}
        </p>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-7 w-7 shrink-0"
        onClick={startEditing}
        aria-label={`Editar comentário de ${label}`}
      >
        <Pencil className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
