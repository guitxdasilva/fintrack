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
import { Skeleton } from "@/common/components/ui/skeleton";
import { errorMessage } from "@/lib/api-client";
import { formatDate } from "@/lib/utils";
import { usePushNotifications } from "../hooks/usePushNotifications";

export function NotificationsSettingsCard() {
  const push = usePushNotifications();

  async function run(action: () => Promise<unknown>, success: string, failure: string) {
    try {
      await action();
      toast.success(success);
    } catch (error) {
      toast.error(errorMessage(error, failure));
    }
  }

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
              Alertas ao chegar a 50%, 80% e 100% de um orçamento, e resumo da semana no domingo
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
                <p className="text-xs font-medium text-muted-foreground">Aparelhos que recebem</p>
                <ul className="divide-y rounded-lg border">
                  {push.devices.map((d) => (
                    <li key={d.id} className="flex items-center justify-between gap-3 px-3 py-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {d.label || "Aparelho"}
                          {d.endpoint === push.endpoint && (
                            <span className="ml-2 text-xs font-normal text-muted-foreground">(este)</span>
                          )}
                        </p>
                        <p className="text-xs text-muted-foreground">desde {formatDate(d.createdAt)}</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Remover ${d.label || "aparelho"}`}
                        disabled={push.removeDevice.isPending}
                        onClick={() =>
                          run(
                            () =>
                              d.endpoint === push.endpoint
                                ? push.disable.mutateAsync()
                                : push.removeDevice.mutateAsync(d.id),
                            "Aparelho removido",
                            "Erro ao remover"
                          )
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="text-xs text-muted-foreground">
              Cada pessoa ativa no próprio celular. Todos os aparelhos da lista recebem os alertas desta conta.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
