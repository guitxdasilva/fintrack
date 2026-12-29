import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Política de Privacidade - Finplanix",
  description: "Como o Finplanix trata seus dados, inclusive quando você usa o Muse no WhatsApp.",
};

const UPDATED_AT = "29 de dezembro de 2026";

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
              <strong>Conta:</strong> nome, e-mail (confirmado no cadastro) e senha, guardada apenas como hash.
            </li>
            <li>
              <strong>Dados financeiros que você cadastra:</strong> transações, categorias, cartões, orçamentos,
              metas, saldo e comentários sobre meses e semanas.
            </li>
            <li>
              <strong>Muse (opcional):</strong> o nome de cada token que você cria, a data do último uso e os
              lançamentos, correções e regras de categoria enviados por ele, com o nome de quem os fez. O token é
              guardado apenas como hash e é mostrado uma única vez, na criação.
            </li>
            <li>
              <strong>Notificações (opcional):</strong> o endereço de notificação de cada aparelho que você ativa, o
              nome do aparelho e quais avisos ele recebe.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">3. Como funciona o Muse</h2>
          <p>
            O Muse é o assistente de inteligência artificial da Meta no WhatsApp. Se você decidir conectá-lo, cria
            um token em Configurações e o cadastra no Muse pelo link seguro que ele oferece. A partir daí, o Muse
            acessa a sua conta pela nossa API para fazer o que você pedir: lançar, consultar, corrigir ou excluir
            transações, ler e escrever comentários e ensinar regras de categoria.
          </p>
          <p>
            Para responder às suas perguntas, o Muse recebe os dados necessários, como lançamentos, totais e
            contas a pagar do período consultado. As conversas e esses dados passam a ser tratados também pela
            Meta, conforme a política de privacidade da Meta e do WhatsApp. O Finplanix não lê as suas conversas
            com o Muse: recebe apenas os pedidos que ele envia à API. De cada lançamento recebido, guardamos uma
            identificação e um resumo (descrição e valor) para não registrar o mesmo gasto duas vezes.
          </p>
          <p>
            Lançamentos feitos pelo Muse entram marcados para revisão. Você pode revogar um token a qualquer
            momento em Configurações: o acesso é cortado na hora, e o que já foi lançado continua na sua conta.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">4. Compartilhamento</h2>
          <p>
            Não vendemos nem compartilhamos seus dados para publicidade. Usamos apenas os provedores necessários
            para o funcionamento do serviço: hospedagem e banco de dados, envio de e-mails (confirmação de cadastro
            e recuperação de senha) e o serviço de notificações do seu navegador. Quando você conecta o Muse, ele
            acessa os dados da sua conta nos limites descritos acima.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">5. Retenção e exclusão</h2>
          <p>
            Seus dados ficam guardados enquanto sua conta existir. Ao excluir a conta em Configurações, todos os
            dados, inclusive tokens do Muse, aparelhos de notificação e registros de lançamentos por mensagem, são
            apagados de forma permanente. O que já foi enviado ao Muse durante as conversas segue as regras de
            retenção da Meta.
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
