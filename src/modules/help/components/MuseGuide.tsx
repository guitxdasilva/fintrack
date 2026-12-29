"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Check, Copy, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/common/components/ui/button";
import { museInstructions } from "../domain/muse-instructions";
import { Bullets, Steps, SubTitle, Tip } from "./HelpBlocks";

const EXAMPLES: { group: string; phrases: string[] }[] = [
  {
    group: "Lançar",
    phrases: [
      "Gastei 52,90 no mercado no Nubank",
      "Comprei uma TV de 2.400 em 10x no Inter",
      "Paguei 120 de luz no Pix",
      "Recebi 5.000 de salário",
      "Ontem almoço 38 no débito",
    ],
  },
  {
    group: "Consultar",
    phrases: [
      "Quanto gastei esse mês?",
      "Quanto gastamos com mercado essa semana?",
      "O que eu tenho pra pagar até dia 10?",
      "Como está o orçamento de lazer?",
      "Quanto a Thaísy gastou no cartão em dezembro?",
    ],
  },
  {
    group: "Corrigir",
    phrases: [
      "O último era 45, não 54",
      "Muda o Uber de ontem para Transporte",
      "Apaga o lançamento do cinema",
      "Marca a conta de luz como paga",
    ],
  },
  {
    group: "Ensinar e anotar",
    phrases: [
      "Sempre que aparecer Bourbon é Mercado",
      "Anota em dezembro: gastamos muito com presentes de Natal",
      "Comentário nesta semana: viagem para a praia",
    ],
  },
];

/** Address of this site, as the browser sees it (the public URL in production). */
const SITE_URL = "https://fintrack-gts.vercel.app";
function useSiteUrl() {
  return useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => SITE_URL
  );
}

function CopyText({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Mensagem copiada");
      setTimeout(() => setCopied(false), 3000);
    } catch {
      toast.error("Não foi possível copiar. Selecione e copie manualmente.");
    }
  }

  return (
    <Button type="button" variant="outline" size="sm" onClick={copy} className="gap-2">
      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      {copied ? "Copiado" : label}
    </Button>
  );
}

function CopyInstructions() {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(museInstructions(window.location.origin));
      setCopied(true);
      toast.success("Instruções copiadas");
      setTimeout(() => setCopied(false), 3000);
    } catch {
      toast.error("Não foi possível copiar. Tente de novo pelo navegador.");
    }
  }

  return (
    <Button type="button" onClick={copy} className="gap-2">
      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      {copied ? "Copiado" : "Copiar instruções para o Muse"}
    </Button>
  );
}

export function MuseGuide() {
  const site = useSiteUrl();
  const connectMessage = `Quero conectar o Finplanix (${site}). Vou te enviar um token de acesso: abra uma caixa segura para eu colar. Salve esse token só para o site ${site} e use apenas para falar com ele.`;

  return (
    <>
      <p>
        O <strong>Muse</strong> é o assistente de IA da Meta no WhatsApp. Conectado ao Finplanix, ele vira um jeito
        rápido de lançar e consultar gastos: você escreve como falaria com alguém (&quot;gastei 52,90 no mercado no
        Nubank&quot;) e ele registra no app. Cada pessoa da casa pode usar o próprio Muse na mesma conta.
      </p>

      <SubTitle>Como conectar (uma vez por pessoa)</SubTitle>
      <Steps>
        <li>
          No Finplanix, abra{" "}
          <Link href="/settings#muse" className="font-medium text-primary hover:underline">
            Configurações → Muse
          </Link>
          , escreva o nome da pessoa (ex.: &quot;Thaísy&quot;) e toque em <strong>Criar token</strong>.
        </li>
        <li>
          Copie o token que aparece. Ele só é mostrado <strong>uma vez</strong>; se perder, revogue e crie outro.
        </li>
        <li>
          No WhatsApp, abra a conversa com o Muse e avise que vai enviar um token, pedindo que ele abra uma{" "}
          <strong>caixa segura</strong>. Diga também que o token é do site{" "}
          <strong className="break-all">{site}</strong>, para ele salvar o token só para esse site e não usar em
          outros lugares. Você pode mandar esta mensagem:
          <div className="mt-2 space-y-2 rounded-lg border bg-muted/50 p-3">
            <p className="italic">&ldquo;{connectMessage}&rdquo;</p>
            <CopyText text={connectMessage} label="Copiar mensagem" />
          </div>
          <p className="mt-2">
            Quando a caixa segura abrir, cole o token <strong>dentro dela</strong>. Nunca cole o token direto na
            conversa.
          </p>
        </li>
        <li>
          Toque no botão abaixo e cole as instruções na conversa com o Muse. Elas explicam a ele o endereço do app,
          o que ele pode fazer e como responder.
        </li>
        <li>Teste: mande &quot;gastei 10 de café&quot; e veja o lançamento aparecer em Transações.</li>
      </Steps>

      <div className="flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted-foreground">As instruções não contêm o token e podem ser coladas no chat.</p>
        <CopyInstructions />
      </div>

      <div className="flex gap-2 rounded-lg bg-destructive/10 p-3">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
        <p>
          <strong>Nunca mande o token pela conversa</strong>, nem para o Muse, nem para outra pessoa. Quem tem o token
          consegue lançar e ver os gastos da conta. Se ele vazar, revogue em Configurações → Muse: o acesso cai na
          hora e os lançamentos feitos continuam.
        </p>
      </div>

      <SubTitle>O que você pode pedir</SubTitle>
      <div className="grid gap-3 sm:grid-cols-2">
        {EXAMPLES.map((e) => (
          <div key={e.group} className="rounded-lg border p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{e.group}</p>
            <ul className="space-y-1.5">
              {e.phrases.map((p) => (
                <li key={p} className="rounded-md bg-muted px-2.5 py-1.5">
                  &ldquo;{p}&rdquo;
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <SubTitle>O que acontece depois</SubTitle>
      <Bullets>
        <li>
          O lançamento entra com o <strong>nome da pessoa</strong> do token e fica <strong>marcado para revisão</strong>.
          Em Transações aparece o aviso &quot;lançamentos por mensagem para revisar&quot;: confirme, edite ou exclua.
        </li>
        <li>
          Compras no cartão de crédito vão para a <strong>fatura certa</strong> pelo dia de fechamento; parceladas
          viram uma parcela por mês.
        </li>
        <li>
          Sem categoria, o app escolhe pela descrição e pelas <strong>regras que você ensinou</strong> (&quot;Bourbon é
          Mercado&quot;). As regras valem para todos da conta.
        </li>
        <li>
          Os aparelhos com a notificação <strong>Lançamentos pelo Muse</strong> ligada (em Configurações →
          Notificações) recebem um aviso a cada lançamento, de qualquer pessoa da conta.
        </li>
        <li>Se a mensagem chegar duas vezes, o lançamento não duplica.</li>
      </Bullets>

      <Tip>
        Quanto mais claro, melhor: valor, o que foi e como pagou (&quot;no Nubank&quot;, &quot;no Pix&quot;,
        &quot;em 3x&quot;). Use os mesmos nomes de cartões e categorias que estão no app. Para gastos em outro dia,
        diga a data (&quot;ontem&quot;, &quot;dia 5&quot;).
      </Tip>

      <SubTitle>Problemas comuns</SubTitle>
      <Bullets>
        <li>
          <strong>&quot;Não autorizado&quot;:</strong> o token foi revogado ou cadastrado errado. Crie um novo e
          cadastre de novo pelo link seguro.
        </li>
        <li>
          <strong>Foi para a categoria errada:</strong> peça para corrigir e ensinar (&quot;muda para Mercado e lembra
          que Bourbon é Mercado&quot;).
        </li>
        <li>
          <strong>&quot;Cartão (ou categoria) não encontrado&quot;:</strong> o nome precisa bater com um cartão
          cadastrado em Cartões ou uma categoria em Categorias. O Muse recebe a lista dos nomes válidos e pode
          tentar de novo.
        </li>
        <li>
          <strong>O Muse parece não saber do Finplanix:</strong> cole as instruções de novo na conversa.
        </li>
      </Bullets>
    </>
  );
}
