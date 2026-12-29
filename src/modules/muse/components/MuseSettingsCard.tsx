"use client";

import { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Bot, Check, Copy, KeyRound, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/common/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/common/components/ui/card";
import { Input } from "@/common/components/ui/input";
import { Skeleton } from "@/common/components/ui/skeleton";
import { ConfirmDialog } from "@/common/components/ConfirmDialog";
import { errorMessage } from "@/lib/api-client";
import { useCreateMuseToken, useMuseTokens, useRevokeMuseToken, type MuseTokenInfo } from "../hooks/useMuseTokens";

const MAX_TOKENS = 5;

const when = (iso: string) => format(new Date(iso), "dd/MM/yyyy HH:mm", { locale: ptBR });

/** The token, shown once right after it is created. */
function NewToken({ label, token, onDone }: { label: string; token: string; onDone: () => void }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(token);
      setCopied(true);
      toast.success("Token copiado");
    } catch {
      toast.error("Não foi possível copiar. Selecione e copie manualmente.");
    }
  }

  return (
    <div className="space-y-2 rounded-lg border border-amber-500/40 bg-amber-500/5 p-3">
      <p className="text-sm font-medium">Token de {label}</p>
      <p className="text-xs text-muted-foreground">
        Copie agora e cadastre no Muse pelo link seguro dele. Este token não aparece de novo.
      </p>
      <div className="flex gap-2">
        <Input readOnly value={token} className="font-mono text-xs" onFocus={(e) => e.target.select()} />
        <Button type="button" variant="outline" size="icon" onClick={copy} aria-label="Copiar token">
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        </Button>
      </div>
      <div className="flex justify-end">
        <Button type="button" size="sm" variant="ghost" onClick={onDone}>
          Já copiei
        </Button>
      </div>
    </div>
  );
}

function TokenList({ tokens }: { tokens: MuseTokenInfo[] }) {
  const revoke = useRevokeMuseToken();
  const [confirm, setConfirm] = useState<MuseTokenInfo | null>(null);

  async function handleRevoke() {
    if (!confirm) return;
    try {
      await revoke.mutateAsync(confirm.id);
      toast.success(`Token de ${confirm.label} revogado`);
      setConfirm(null);
    } catch (error) {
      toast.error(errorMessage(error, "Erro ao revogar"));
    }
  }

  if (tokens.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhum token criado.</p>;
  }

  return (
    <>
      <ul className="divide-y rounded-lg border">
        {tokens.map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-3 px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <KeyRound className="h-4 w-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{t.label}</p>
                <p className="text-xs text-muted-foreground">
                  {t.lastUsedAt ? `Último uso ${when(t.lastUsedAt)}` : `Criado ${when(t.createdAt)} · nunca usado`}
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`Revogar token de ${t.label}`}
              onClick={() => setConfirm(t)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={!!confirm}
        onOpenChange={(open) => !open && setConfirm(null)}
        title="Revogar token?"
        description={`O Muse de ${confirm?.label ?? ""} deixa de acessar sua conta na hora. Os lançamentos já feitos continuam.`}
        confirmLabel="Revogar"
        onConfirm={handleRevoke}
        loading={revoke.isPending}
      />
    </>
  );
}

/**
 * Tokens for Meta's Muse assistant, one per person: what each one enters is
 * recorded with their name.
 */
export function MuseSettingsCard() {
  const { data: tokens, isLoading } = useMuseTokens();
  const create = useCreateMuseToken();
  const [label, setLabel] = useState("");
  const [created, setCreated] = useState<{ label: string; token: string } | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!label.trim()) {
      toast.error("Informe de quem é o token");
      return;
    }
    try {
      const result = await create.mutateAsync(label.trim());
      setCreated({ label: result.label, token: result.token });
      setLabel("");
    } catch (error) {
      toast.error(errorMessage(error, "Erro ao criar token"));
    }
  }

  return (
    <Card id="muse" className="transition-all duration-200 hover:shadow-md scroll-mt-24">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-500/10">
            <Bot className="h-5 w-5 text-violet-600" />
          </div>
          <div>
            <CardTitle>Muse (assistente da Meta)</CardTitle>
            <CardDescription>
              Lance, consulte e corrija gastos conversando com o Muse no WhatsApp
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading || !tokens ? <Skeleton className="h-16 w-full" /> : <TokenList tokens={tokens} />}

        {created && <NewToken {...created} onDone={() => setCreated(null)} />}

        {tokens && tokens.length < MAX_TOKENS ? (
          <form onSubmit={handleCreate} className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-2">
              <label htmlFor="museLabel" className="text-sm font-medium">
                Novo token para
              </label>
              <Input
                id="museLabel"
                placeholder="Ex: Thaísy"
                maxLength={40}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
              Criar token
            </Button>
          </form>
        ) : tokens ? (
          <p className="text-xs text-muted-foreground">Limite de {MAX_TOKENS} tokens por conta.</p>
        ) : null}

        <p className="text-xs text-muted-foreground">
          Cada pessoa usa o próprio token, e os lançamentos dela ficam com o nome dela. Nunca mande o token pelo
          chat: cadastre pelo link seguro que o Muse oferece.{" "}
          <Link href="/help#muse" className="font-medium text-primary hover:underline">
            Veja o passo a passo
          </Link>
          .
        </p>
      </CardContent>
    </Card>
  );
}
