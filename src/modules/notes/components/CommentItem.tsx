"use client";

import { useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Loader2, MoreVertical, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/common/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/common/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/common/components/ConfirmDialog";
import { errorMessage } from "@/lib/api-client";
import { NOTE_MAX_LENGTH, type PeriodNoteData } from "../domain/notes";
import { cn } from "@/lib/utils";
import { useDeleteNote, useEditNote } from "../hooks/useNotes";

export function CommentText({
  value,
  onChange,
  id,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  id: string;
  placeholder?: string;
}) {
  return (
    <div className="space-y-1">
      <textarea
        id={id}
        className="min-h-20 w-full resize-y rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
        placeholder={placeholder ?? "Escreva uma observação sobre os gastos..."}
        maxLength={NOTE_MAX_LENGTH}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoFocus
      />
      <p className="text-right text-xs text-muted-foreground">
        {value.length}/{NOTE_MAX_LENGTH}
      </p>
    </div>
  );
}

/**
 * One comment: its period (with a "Mensal"/"Semanal" badge when `badge`),
 * text, author and date, and a ⋮ menu to edit in place or delete.
 */
export function CommentItem({
  note,
  title,
  badge = false,
  className,
}: {
  note: PeriodNoteData;
  /** Period title ("Dezembro 2026", "30/11 a 06/12"); omitted when the context already says it. */
  title?: string;
  badge?: boolean;
  className?: string;
}) {
  const edit = useEditNote();
  const remove = useDeleteNote();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(note.text);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) {
      toast.error("Escreva o comentário ou exclua");
      return;
    }
    try {
      await edit.mutateAsync({ id: note.id, text });
      setEditing(false);
      toast.success("Comentário atualizado");
    } catch (error) {
      toast.error(errorMessage(error, "Erro ao salvar comentário"));
    }
  }

  async function handleDelete() {
    try {
      await remove.mutateAsync(note.id);
      setConfirmDelete(false);
      toast.success("Comentário excluído");
    } catch (error) {
      toast.error(errorMessage(error, "Erro ao excluir comentário"));
    }
  }

  const monthly = note.kind === "MONTH";

  return (
    <div className={cn("rounded-lg border bg-card p-3", className)}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          {(title || badge) && (
            <div className="mb-1 flex flex-wrap items-center gap-2">
              {title && <p className="text-sm font-semibold">{title}</p>}
              {badge && (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-medium",
                    monthly
                      ? "bg-violet-500/15 text-violet-700 dark:text-violet-300"
                      : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  )}
                >
                  {monthly ? "Mensal" : "Semanal"}
                </span>
              )}
            </div>
          )}
          {editing ? (
            <form onSubmit={save} className="space-y-2">
              <CommentText id={`edit-${note.id}`} value={text} onChange={setText} />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={edit.isPending}
                  onClick={() => {
                    setText(note.text);
                    setEditing(false);
                  }}
                >
                  Cancelar
                </Button>
                <Button type="submit" size="sm" disabled={edit.isPending}>
                  {edit.isPending && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />}
                  Salvar
                </Button>
              </div>
            </form>
          ) : (
            <p className="whitespace-pre-line break-words text-sm">{note.text}</p>
          )}
          <p className="mt-1.5 text-xs text-muted-foreground">
            {note.author ? `${note.author} · ` : ""}
            {format(new Date(note.createdAt), "dd/MM/yyyy · HH:mm", { locale: ptBR })}
            {note.updatedAt !== note.createdAt && " · editado"}
          </p>
        </div>

        {!editing && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="-mr-1 -mt-1 h-8 w-8 shrink-0" aria-label="Ações do comentário">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => {
                  setText(note.text);
                  setEditing(true);
                }}
              >
                <Pencil className="mr-2 h-4 w-4" />
                Editar
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setConfirmDelete(true)} className="text-red-600 focus:text-red-600">
                <Trash2 className="mr-2 h-4 w-4" />
                Excluir
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Excluir comentário?"
        description="Esta ação não pode ser desfeita."
        confirmLabel="Excluir"
        onConfirm={handleDelete}
        loading={remove.isPending}
      />
    </div>
  );
}
