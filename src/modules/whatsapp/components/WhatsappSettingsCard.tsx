"use client";

import { useState } from "react";
import { Loader2, MessageCircle, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/common/components/ui/button";
import { Input } from "@/common/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/common/components/ui/card";
import { Skeleton } from "@/common/components/ui/skeleton";
import { errorMessage } from "@/lib/api-client";
import {
  useAddWhatsappPhone,
  useRemoveWhatsappPhone,
  useWhatsappSettings,
  type WhatsappSettings,
} from "../hooks/useWhatsapp";

const MAX_PHONES = 5;
const EXAMPLES = ["viezzer 22 no crédito", "uber 18 pix", "tv 3000 em 10x no nubank", "recebi 1500 freela"];

function PhoneList({ settings }: { settings: WhatsappSettings }) {
  const remove = useRemoveWhatsappPhone();

  async function handleRemove(id: string) {
    try {
      await remove.mutateAsync(id);
      toast.success("Número desvinculado");
    } catch (error) {
      toast.error(errorMessage(error, "Erro ao desvincular"));
    }
  }

  if (settings.phones.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhum número vinculado. Adicione o seu abaixo, e o de quem mais usa esta conta.
      </p>
    );
  }

  return (
    <ul className="divide-y rounded-lg border">
      {settings.phones.map((p) => (
        <li key={p.id} className="flex items-center justify-between gap-3 px-3 py-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{p.label || p.phone}</p>
            {p.label && <p className="text-xs text-muted-foreground">{p.phone}</p>}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={`Desvincular ${p.label || p.phone}`}
            disabled={remove.isPending}
            onClick={() => handleRemove(p.id)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </li>
      ))}
    </ul>
  );
}

function AddPhoneForm() {
  const add = useAddWhatsappPhone();
  const [phone, setPhone] = useState("");
  const [label, setLabel] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!phone.trim()) {
      toast.error("Informe o número de WhatsApp");
      return;
    }
    try {
      await add.mutateAsync({ phone, label: label.trim() || undefined });
      setPhone("");
      setLabel("");
      toast.success("WhatsApp vinculado");
    } catch (error) {
      toast.error(errorMessage(error, "Erro ao salvar número"));
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
        <div className="space-y-2">
          <label htmlFor="whatsappPhone" className="text-sm font-medium">
            Número de WhatsApp
          </label>
          <Input
            id="whatsappPhone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="(51) 99999-9999"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="whatsappLabel" className="text-sm font-medium">
            Nome <span className="font-normal text-muted-foreground">(opcional)</span>
          </label>
          <Input
            id="whatsappLabel"
            placeholder="Ex: Ana"
            maxLength={30}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
        </div>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={add.isPending}>
          {add.isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Plus className="mr-2 h-4 w-4" />
          )}
          Adicionar número
        </Button>
      </div>
    </form>
  );
}

function WhatsappContent({ settings }: { settings: WhatsappSettings }) {
  return (
    <CardContent className="space-y-4">
      <PhoneList settings={settings} />

      {settings.phones.length < MAX_PHONES ? (
        <AddPhoneForm />
      ) : (
        <p className="text-xs text-muted-foreground">Limite de {MAX_PHONES} números por conta.</p>
      )}

      <p className="text-xs text-muted-foreground">
        Só mensagens destes números viram lançamentos nesta conta.
      </p>

      {settings.phones.length > 0 && (
        <div className="rounded-lg border bg-muted/40 p-3 text-sm space-y-2">
          <p>
            {settings.botNumber ? (
              <>
                Mande mensagens para <strong className="whitespace-nowrap">{settings.botNumber}</strong>, por exemplo:
              </>
            ) : (
              "Mande mensagens para o número do Finplanix, por exemplo:"
            )}
          </p>
          <ul className="text-muted-foreground space-y-0.5">
            {EXAMPLES.map((example) => (
              <li key={example} className="italic">“{example}”</li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">
            Os lançamentos entram marcados para revisão na página de Transações. Responda
            “desfazer” para apagar o último.
          </p>
        </div>
      )}
    </CardContent>
  );
}

export function WhatsappSettingsCard() {
  const { data, isLoading } = useWhatsappSettings();

  return (
    <Card id="whatsapp" className="transition-all duration-200 hover:shadow-md scroll-mt-24">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10">
            <MessageCircle className="h-5 w-5 text-green-600" />
          </div>
          <div>
            <CardTitle>Lançar pelo WhatsApp</CardTitle>
            <CardDescription>
              Registre gastos mandando uma mensagem, sem abrir o app
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      {isLoading || !data ? (
        <CardContent>
          <Skeleton className="h-24 w-full" />
        </CardContent>
      ) : (
        <WhatsappContent settings={data} />
      )}
    </Card>
  );
}
