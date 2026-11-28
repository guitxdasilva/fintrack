import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Política de Privacidade - Finplanix",
  description: "Como o Finplanix trata seus dados, inclusive as mensagens recebidas pelo WhatsApp.",
};

const UPDATED_AT = "27 de novembro de 2026";

export default function PrivacyPage() {
  const contact = process.env.PRIVACY_CONTACT_EMAIL || process.env.SMTP_EMAIL;

  return (
    <main className="min-h-screen bg-background">
      <article className="mx-auto max-w-3xl space-y-6 px-4 py-12 text-sm leading-relaxed sm:text-base">
        <header className="space-y-2">
          <Link href="/" className="text-sm text-muted-foreground hover:underline">
            ← Finplanix
          </Link>
          <h1 className="text-3xl font-bold tracking-tight">Política de Privacidade</h1>
          <p className="text-muted-foreground">Atualizada em {UPDATED_AT}</p>
        </header>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">1. Quem somos</h2>
          <p>
            O Finplanix é um aplicativo de controle financeiro pessoal. Esta política explica quais dados
            coletamos, para que usamos e quais são os seus direitos, conforme a Lei Geral de Proteção de
            Dados (Lei nº 13.709/2018).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">2. Dados que coletamos</h2>
          <ul className="list-disc space-y-1 pl-6">
            <li>
              <strong>Conta:</strong> nome, e-mail e senha (guardada apenas como hash).
            </li>
            <li>
              <strong>Dados financeiros que você cadastra:</strong> transações, categorias, cartões, metas e saldo.
            </li>
            <li>
              <strong>WhatsApp (opcional):</strong> o número que você vincula nas configurações e o texto das
              mensagens que você envia ao número do Finplanix.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">3. Como usamos o WhatsApp</h2>
          <p>
            Quando você vincula seu número, as mensagens de texto que você envia ao Finplanix são recebidas pela
            API oficial do WhatsApp Business (Meta) e convertidas em lançamentos na sua conta. Guardamos o texto
            de cada mensagem para evitar lançamentos duplicados, permitir desfazer e mostrar as mensagens que não
            foram entendidas. Mensagens de números não vinculados a uma conta são descartadas.
          </p>
          <p>
            Só enviamos mensagens em resposta às suas, para confirmar ou explicar um lançamento. Não enviamos
            propaganda. Você pode desvincular o número a qualquer momento em Configurações.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">4. Compartilhamento</h2>
          <p>
            Não vendemos nem compartilhamos seus dados para publicidade. Usamos apenas os provedores necessários
            para o funcionamento do serviço: hospedagem e banco de dados, envio de e-mails de recuperação de senha
            e a Meta, para o canal de WhatsApp. O tratamento das mensagens pela Meta segue a política de
            privacidade do WhatsApp.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">5. Retenção e exclusão</h2>
          <p>
            Seus dados ficam guardados enquanto sua conta existir. Ao excluir a conta em Configurações, todos os
            dados (inclusive mensagens do WhatsApp) são apagados de forma permanente.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">6. Seus direitos</h2>
          <p>
            Você pode acessar, corrigir, exportar e excluir seus dados pelo próprio aplicativo, ou pedir isso pelo
            contato abaixo.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">7. Contato</h2>
          <p>
            {contact ? (
              <>
                Dúvidas ou pedidos sobre seus dados:{" "}
                <a href={`mailto:${contact}`} className="underline">
                  {contact}
                </a>
                .
              </>
            ) : (
              "Dúvidas ou pedidos sobre seus dados podem ser enviados pelo formulário de feedback do aplicativo."
            )}
          </p>
        </section>
      </article>
    </main>
  );
}
