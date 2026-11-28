"use client";

import { useState } from "react";
import { Loader2, MessageCircle, Save } from "lucide-react";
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
  useSaveWhatsappPhone,
  useWhatsappSettings,
  type WhatsappSettings,
} from "../hooks/useWhatsapp";

const EXAMPLES = ["viezzer 22 no crédito", "uber 18 pix", "tv 3000 em 10x no nubank", "recebi 1500 freela"];

function WhatsappForm({ settings }: { settings: WhatsappSettings }) {
  const save = useSaveWhatsappPhone();
  const [phone, setPhone] = useState(settings.phone ?? "");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!phone.trim()) {
      toast.error("Informe seu número de WhatsApp");
      return;
    }
    try {
      const data = await save.mutateAsync(phone);
      setPhone(data.phone ?? "");
      toast.success("WhatsApp vinculado");
    } catch (error) {
      toast.error(errorMessage(error, "Erro ao salvar número"));
    }
  }

  async function handleUnlink() {
    try {
      await save.mutateAsync(null);
      setPhone("");
      toast.success("WhatsApp desvinculado");
    } catch (error) {
      toast.error(errorMessage(error, "Erro ao desvincular"));
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <label htmlFor="whatsappPhone" className="text-sm font-medium">
            Seu número de WhatsApp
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
          <p className="text-xs text-muted-foreground">
            Só mensagens deste número viram lançamentos na sua conta.
          </p>
        </div>

        {settings.phone && (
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

        <div className="flex justify-end gap-2 pt-2">
          {settings.phone && (
            <Button type="button" variant="ghost" onClick={handleUnlink} disabled={save.isPending}>
              Desvincular
            </Button>
          )}
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            Salvar número
          </Button>
        </div>
      </CardContent>
    </form>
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
        <WhatsappForm key={data.phone ?? "empty"} settings={data} />
      )}
    </Card>
  );
}
