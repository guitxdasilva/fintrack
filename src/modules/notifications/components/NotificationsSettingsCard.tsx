"use client";

import { Bell, BellOff, Download, Loader2, Send, Smartphone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/common/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/common/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/common/components/ui/select";
import { Skeleton } from "@/common/components/ui/skeleton";
import { errorMessage } from "@/lib/api-client";
import { formatDate } from "@/lib/utils";
import {
  usePushNotifications,
  type DevicePreferences,
  type PushDevice,
} from "../hooks/usePushNotifications";

const NOBODY = "__nobody__";

const KINDS: { key: "notifyBudget" | "notifyWeekly" | "notifyWhatsapp"; label: string; hint: string }[] = [
  { key: "notifyBudget", label: "Alertas de orçamento", hint: "50%, 80% e 100% de cada categoria" },
  { key: "notifyWeekly", label: "Resumo da semana", hint: "domingo às 19h" },
  { key: "notifyWhatsapp", label: "Confirmações do WhatsApp", hint: "do que esta pessoa lançar" },
];

async function run(action: () => Promise<unknown>, success: string | null, failure: string) {
  try {
    await action();
    if (success) toast.success(success);
  } catch (error) {
    toast.error(errorMessage(error, failure));
  }
}

function DeviceRow({
  device,
  isThis,
  people,
  onChange,
  onRemove,
  busy,
}: {
  device: PushDevice;
  isThis: boolean;
  people: { id: string; name: string }[];
  onChange: (changes: DevicePreferences) => void;
  onRemove: () => void;
  busy: boolean;
}) {
  const missingOwner = device.notifyWhatsapp && !device.whatsappPhoneId && people.length > 0;

  return (
    <li className="space-y-3 p-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">
            {device.label || "Aparelho"}
            {isThis && <span className="ml-2 text-xs font-normal text-muted-foreground">(este)</span>}
          </p>
          <p className="text-xs text-muted-foreground">desde {formatDate(device.createdAt)}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Remover ${device.label || "aparelho"}`}
          disabled={busy}
          onClick={onRemove}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      {people.length > 0 && (
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
          <label className="text-xs font-medium text-muted-foreground sm:w-24" htmlFor={`owner-${device.id}`}>
            Quem usa
          </label>
          <Select
            value={device.whatsappPhoneId ?? NOBODY}
            onValueChange={(value) => onChange({ whatsappPhoneId: value === NOBODY ? null : value })}
          >
            <SelectTrigger id={`owner-${device.id}`} className="h-8 w-full sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NOBODY}>Ninguém definido</SelectItem>
              {people.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="space-y-1.5">
        {KINDS.map((kind) => (
          <label key={kind.key} className="flex cursor-pointer items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 accent-violet-600"
              checked={device[kind.key]}
              onChange={(e) => onChange({ [kind.key]: e.target.checked })}
            />
            <span>
              {kind.label} <span className="text-xs text-muted-foreground">({kind.hint})</span>
            </span>
          </label>
        ))}
      </div>

      {missingOwner && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          Escolha quem usa este aparelho para receber as confirmações do WhatsApp.
        </p>
      )}
    </li>
  );
}

export function NotificationsSettingsCard() {
  const push = usePushNotifications();
  const busy = push.enable.isPending || push.disable.isPending;

  return (
    <Card id="notificacoes" className="transition-all duration-200 hover:shadow-md scroll-mt-24">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-500/10">
            <Bell className="h-5 w-5 text-violet-500" />
          </div>
          <div>
            <CardTitle>Notificações no celular</CardTitle>
            <CardDescription>
              Alertas de orçamento, resumo da semana e confirmação do que foi lançado pelo WhatsApp
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {push.supported === null || push.isLoading ? (
          <Skeleton className="h-20 w-full" />
        ) : !push.supported ? (
          <p className="text-sm text-muted-foreground">
            Este navegador não recebe notificações. No Android, abra o Finplanix no Chrome.
          </p>
        ) : (
          <>
            {!push.installed && (
              <div className="flex flex-col gap-3 rounded-lg border bg-muted/40 p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    Instale o Finplanix no celular para abrir como app.
                    {!push.canInstall && " No Chrome do Android: menu ⋮ → Instalar app (ou Adicionar à tela inicial)."}
                  </p>
                </div>
                {push.canInstall && (
                  <Button variant="outline" size="sm" onClick={push.install}>
                    <Download className="mr-2 h-4 w-4" />
                    Instalar app
                  </Button>
                )}
              </div>
            )}

            {push.permission === "denied" ? (
              <p className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
                As notificações estão bloqueadas para o Finplanix neste aparelho. Libere em
                Configurações do Android → Apps → Finplanix (ou Chrome) → Notificações, e volte aqui.
              </p>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm">
                  {push.enabledHere ? (
                    <>✅ Ativadas <strong>neste aparelho</strong>.</>
                  ) : (
                    "Desativadas neste aparelho."
                  )}
                </p>
                <div className="flex gap-2">
                  {push.enabledHere ? (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={push.test.isPending}
                        onClick={() => run(() => push.test.mutateAsync(), "Notificação de teste enviada", "Erro ao enviar teste")}
                      >
                        {push.test.isPending ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="mr-2 h-4 w-4" />
                        )}
                        Testar
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={busy}
                        onClick={() => run(() => push.disable.mutateAsync(), "Notificações desativadas", "Erro ao desativar")}
                      >
                        <BellOff className="mr-2 h-4 w-4" />
                        Desativar
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="sm"
                      disabled={busy || !push.serverReady}
                      onClick={() => run(() => push.enable.mutateAsync(), "Notificações ativadas", "Erro ao ativar")}
                    >
                      {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Bell className="mr-2 h-4 w-4" />}
                      Ativar neste aparelho
                    </Button>
                  )}
                </div>
              </div>
            )}

            {push.devices.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Aparelhos que recebem: escolha o que cada um recebe
                </p>
                <ul className="divide-y rounded-lg border">
                  {push.devices.map((d) => {
                    const isThis = d.endpoint === push.endpoint;
                    return (
                      <DeviceRow
                        key={d.id}
                        device={d}
                        isThis={isThis}
                        people={push.people}
                        busy={push.removeDevice.isPending || busy}
                        onChange={(changes) =>
                          run(() => push.updateDevice.mutateAsync({ id: d.id, ...changes }), null, "Erro ao salvar preferência")
                        }
                        onRemove={() =>
                          run(
                            () => (isThis ? push.disable.mutateAsync() : push.removeDevice.mutateAsync(d.id)),
                            "Aparelho removido",
                            "Erro ao remover"
                          )
                        }
                      />
                    );
                  })}
                </ul>
              </div>
            )}

            <p className="text-xs text-muted-foreground">
              Cada pessoa ativa no próprio celular. As confirmações do WhatsApp vão só para os aparelhos de quem
              mandou a mensagem.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
