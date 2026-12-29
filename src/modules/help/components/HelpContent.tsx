import Link from "next/link";
import {
  ArrowLeftRight,
  Bell,
  Bot,
  CalendarClock,
  CircleHelp,
  CreditCard,
  LayoutDashboard,
  MessageSquareText,
  PiggyBank,
  Rocket,
  ShieldCheck,
  Target,
  TrendingUp,
} from "lucide-react";
import { Bullets, HelpSection, Steps, SubTitle, Tip } from "./HelpBlocks";
import { MuseGuide } from "./MuseGuide";

const TOPICS = [
  { id: "comecar", label: "Primeiros passos" },
  { id: "muse", label: "Muse" },
  { id: "dashboard", label: "Dashboard" },
  { id: "transacoes", label: "Transações" },
  { id: "cartoes", label: "Cartões e faturas" },
  { id: "a-pagar", label: "Contas a pagar" },
  { id: "orcamento", label: "Categorias e orçamento" },
  { id: "projecao", label: "Projeção" },
  { id: "comentarios", label: "Comentários" },
  { id: "metas", label: "Metas" },
  { id: "notificacoes", label: "Notificações" },
  { id: "conta", label: "Conta e segurança" },
  { id: "duvidas", label: "Dúvidas frequentes" },
];

const L = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Link href={href} className="font-medium text-primary hover:underline">
    {children}
  </Link>
);

export function HelpContent() {
  return (
    <div className="space-y-4">
      <nav aria-label="Tópicos" className="flex flex-wrap gap-2">
        {TOPICS.map((t) => (
          <a
            key={t.id}
            href={`#${t.id}`}
            className="rounded-full border px-3 py-1 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {t.label}
          </a>
        ))}
      </nav>

      <HelpSection id="comecar" icon={Rocket} title="Primeiros passos" summary="O que configurar para o app trabalhar por você" defaultOpen>
        <Steps>
          <li>
            <strong>Informe seu saldo</strong> em <L href="/settings#saldo">Configurações → Saldo atual</L>: quanto
            você tem somando suas contas, e em qual data. Com ele, o Dashboard mostra o saldo de hoje e a Projeção
            mostra quanto vai sobrar em cada mês.
          </li>
          <li>
            <strong>Cadastre seus cartões</strong> em <L href="/cards">Cartões</L> com o dia de fechamento e o dia
            de vencimento da fatura. É isso que coloca cada compra na fatura certa e mostra quando pagar.
          </li>
          <li>
            <strong>Revise as categorias</strong> em <L href="/categories">Categorias</L> e, se quiser, defina um
            orçamento mensal para as principais.
          </li>
          <li>
            <strong>Lance suas contas fixas</strong> (aluguel, internet, salário) como &quot;Fixa&quot;: elas se
            repetem sozinhas nos próximos meses.
          </li>
          <li>
            <strong>Ative as notificações</strong> neste aparelho em{" "}
            <L href="/settings">Configurações → Notificações no celular</L>.
          </li>
          <li>
            <strong>Conecte o Muse</strong> para lançar pelo WhatsApp (veja a seção <a href="#muse" className="font-medium text-primary hover:underline">Muse</a>).
          </li>
        </Steps>
        <Tip>
          Quer rever o passeio pelas telas? Toque no seu avatar, no canto superior direito, e escolha{" "}
          <strong>Tour Guiado</strong>.
        </Tip>
      </HelpSection>

      <HelpSection id="muse" icon={Bot} title="Muse: lance e consulte pelo WhatsApp" summary="Conectar, o que pedir e como revisar">
        <MuseGuide />
      </HelpSection>

      <HelpSection id="dashboard" icon={LayoutDashboard} title="Dashboard" summary="O resumo do mês em uma tela">
        <Bullets>
          <li>Use as setas no topo para trocar de mês; <strong>Hoje</strong> volta para o mês atual.</li>
          <li>
            Os cards <strong>Receitas, Despesas, Pago e Pendente</strong> são clicáveis: cada um abre só as transações
            que ele soma. As compras de um cartão aparecem juntas; toque para abrir a fatura.
          </li>
          <li>
            <strong>Saldo Atual</strong> é quanto você tem hoje (a partir do saldo informado em Configurações). Sem
            saldo informado, o card vira <strong>Resultado do Mês</strong>: receitas menos despesas do mês.
          </li>
          <li>
            <strong>Próximos vencimentos</strong> mostra o que falta pagar no mês e até quando. &quot;Ver tudo&quot;
            abre a aba A pagar.
          </li>
          <li>
            Em <strong>Despesas por Categoria</strong>, toque numa fatia ou na legenda para ver o total e os
            lançamentos daquela categoria.
          </li>
          <li>Os cards de <strong>Comentários</strong> e <strong>Orçamento</strong> resumem o mês; veja as seções próprias abaixo.</li>
        </Bullets>
      </HelpSection>

      <HelpSection id="transacoes" icon={ArrowLeftRight} title="Transações" summary="Lançar, organizar, marcar como pago, importar e exportar">
        <SubTitle>Lançar</SubTitle>
        <Bullets>
          <li>
            <strong>Nova Despesa</strong> ou <strong>Nova Receita</strong>. Escolha a forma de pagamento (Pix,
            Cartão, Dinheiro, Transferência, Boleto) e, no cartão, se foi crédito ou débito.
          </li>
          <li>
            <strong>Variável</strong> é um gasto avulso. <strong>Fixa</strong> se repete todo mês pelo número de
            meses que você escolher (aluguel, assinatura, salário).
          </li>
          <li>
            <strong>Parcelado</strong> (de 2 a 48 vezes) cria uma parcela por mês, cada uma na fatura do seu mês.
          </li>
          <li>
            Toda despesa nova começa como <strong>Pendente</strong>. Marque como paga quando pagar: é isso que separa
            &quot;Pago&quot; de &quot;Pendente&quot; no Dashboard e em A pagar.
          </li>
        </Bullets>

        <SubTitle>As abas</SubTitle>
        <Bullets>
          <li>
            <strong>Todas:</strong> busca, filtros por tipo e categoria, e o ícone de filtros avançados (status, fixa
            ou variável, forma de pagamento, cartão). Mostra até 200 lançamentos; use os filtros para achar o resto.
          </li>
          <li><strong>Cartões:</strong> a fatura de cada cartão, com &quot;Pagar fatura&quot;, &quot;Nova compra&quot; e &quot;Adicionar reembolso&quot;.</li>
          <li><strong>Fixas:</strong> contas e receitas fixas do mês, com quanto já foi pago e quanto falta.</li>
          <li><strong>Avulsas:</strong> o que não foi no cartão, agrupado por categoria.</li>
          <li><strong>A pagar:</strong> tudo do mês por data de vencimento (veja Contas a pagar).</li>
        </Bullets>

        <SubTitle>Marcar como pago, editar e excluir</SubTitle>
        <Bullets>
          <li>
            <strong>Toque no ícone</strong> à esquerda de um lançamento para selecioná-lo. Com vários selecionados,
            aparece a barra para <strong>Marcar Pago / Desmarcar Pago</strong> ou <strong>Excluir</strong> de uma vez.
          </li>
          <li>
            Nas abas <strong>Fixas</strong> e <strong>A pagar</strong>, tocar no ícone já marca ou desmarca como pago.
          </li>
          <li>O menu ⋮ de cada lançamento tem Editar, Marcar como pago, Reembolsar (compras no cartão) e Excluir.</li>
          <li>
            Em parcelas e fixas, o app pergunta o alcance: <strong>Só esta</strong>, <strong>Esta e as
            próximas</strong> ou <strong>Todas</strong>. A data só muda em &quot;Só esta&quot;.
          </li>
        </Bullets>

        <SubTitle>Reembolsos (estornos)</SubTitle>
        <Bullets>
          <li>
            <strong>Reembolsar</strong> no menu ⋮ de uma compra no cartão: total ou parcial. O valor sai da fatura e
            do gasto da categoria; não conta como receita.
          </li>
          <li>
            <strong>Adicionar reembolso</strong> na aba Cartões: um crédito na fatura que não está ligado a uma compra
            específica.
          </li>
        </Bullets>

        <SubTitle>Importar, duplicar e exportar</SubTitle>
        <Bullets>
          <li>
            <strong>Importar</strong> aceita extratos em CSV ou PDF (Nubank, Inter, Itaú, Bradesco, C6, Santander, BB,
            Caixa). Antes de importar você vê a lista, desmarca o que não quer e ajusta as categorias sugeridas.
          </li>
          <li>
            <strong>Mais → Duplicar mês</strong> copia lançamentos de um mês para outro, como pendentes. Parcelas
            ficam de fora, porque já existem nos meses seguintes.
          </li>
          <li><strong>Mais → Exportar CSV ou PDF</strong> baixa os lançamentos do filtro atual.</li>
        </Bullets>

        <SubTitle>Avisos no topo</SubTitle>
        <Bullets>
          <li>
            <strong>Lançamentos por mensagem para revisar:</strong> o que chegou pelo Muse. Toque em Revisar e
            confirme, edite ou exclua.
          </li>
          <li>
            <strong>Lançamentos que parecem recorrentes:</strong> o app percebeu um gasto que se repete. &quot;Tornar
            fixa&quot; marca os anteriores como fixos e cria os próximos meses; &quot;Ignorar&quot; não pergunta mais
            sobre ele.
          </li>
        </Bullets>
      </HelpSection>

      <HelpSection id="cartoes" icon={CreditCard} title="Cartões e faturas" summary="Fechamento, vencimento e em qual fatura cada compra cai">
        <Bullets>
          <li>
            <strong>Fechamento:</strong> um dia fixo do mês ou &quot;dias antes do fim do mês&quot;, como o seu banco
            usa. Compras até o fechamento entram na fatura que fecha naquele dia; depois dele, vão para a fatura
            seguinte.
          </li>
          <li>
            <strong>Vencimento:</strong> o dia em que a fatura deve ser paga. Ele aparece em A pagar e em Próximos
            vencimentos.
          </li>
          <li>
            Sem dia de fechamento, o cartão mostra as compras do mês inteiro, sem separar por fatura.
          </li>
          <li>
            <strong>Pagar fatura</strong> marca todas as compras pendentes daquela fatura como pagas de uma vez.
          </li>
          <li>
            Uma parcela caiu na fatura errada? Edite o lançamento e ajuste o <strong>Mês da fatura</strong>.
          </li>
        </Bullets>
      </HelpSection>

      <HelpSection id="a-pagar" icon={CalendarClock} title="Contas a pagar" summary="Quanto pagar até cada vencimento">
        <p>
          Em <L href="/transactions?view=bills">Transações → A pagar</L> ficam as faturas dos cartões (no dia de
          vencimento), as contas fixas, parcelas e boletos do mês, agrupados por data.
        </p>
        <Bullets>
          <li>
            No topo: <strong>Total do mês, Pago, A pagar e Atrasado</strong>.
          </li>
          <li>
            Em cada data, <strong>Até este dia</strong> mostra quanto você precisa ter pago até ali. Por exemplo: o
            cartão vence dia 5 e as fixas dia 20, então você vê quanto pagar até o dia 5 e quanto até o dia 20.
          </li>
          <li>
            Fatura tem o botão <strong>Pagar</strong>; nas outras contas, toque no ícone para marcar como paga.
          </li>
          <li>
            Se um cartão aparecer sem vencimento, cadastre o dia em <L href="/cards">Cartões</L>.
          </li>
        </Bullets>
      </HelpSection>

      <HelpSection id="orcamento" icon={PiggyBank} title="Categorias e orçamento" summary="Limites por categoria e alertas">
        <Bullets>
          <li>
            Em <L href="/categories">Categorias</L> você cria, edita (nome, ícone, cor) e define o{" "}
            <strong>orçamento mensal</strong> de cada categoria de despesa. No computador, os botões de editar e
            excluir aparecem ao passar o mouse.
          </li>
          <li>
            Em <L href="/budget">Orçamento</L> você vê quanto já usou de cada limite. A barra fica amarela a partir de
            80% e vermelha ao passar de 100%.
          </li>
          <li>
            Com as notificações ligadas, você recebe um alerta quando uma categoria chega a <strong>50%, 80% e
            100%</strong> do orçamento (um de cada por mês).
          </li>
          <li>Reembolsos diminuem o gasto da categoria.</li>
        </Bullets>
      </HelpSection>

      <HelpSection id="projecao" icon={TrendingUp} title="Projeção" summary="Como devem ficar os próximos meses">
        <Bullets>
          <li>
            Mostra 3, 6 ou 12 meses com o que já está comprometido: <strong>parcelas</strong> e{" "}
            <strong>contas e receitas fixas</strong>.
          </li>
          <li>
            <strong>Com estimativas</strong> soma também os gastos variáveis previstos, pela média dos últimos meses.
            <strong> Só comprometido</strong> mostra apenas o que já está lançado. Valores estimados aparecem com ~.
          </li>
          <li>
            <strong>Este mês</strong> mostra se deve sobrar ou faltar dinheiro, separado em fixas, parcelas e
            variáveis.
          </li>
          <li>
            <strong>Compromissos</strong> lista as parcelas e fixas e em que mês cada parcelamento termina
            (&quot;libera no mês seguinte&quot;).
          </li>
          <li>Com o saldo informado, você vê o saldo previsto no fim de cada mês e o pior mês do período.</li>
          <li>No fim da página: anotações por mês e o comparativo de receitas e despesas dos últimos 6 meses.</li>
        </Bullets>
      </HelpSection>

      <HelpSection id="comentarios" icon={MessageSquareText} title="Comentários" summary="Explique os gastos de um mês ou de uma semana">
        <Bullets>
          <li>
            Anote o que explica os números: &quot;dezembro: presentes de Natal&quot;, &quot;semana da viagem&quot;.
            Cada mês ou semana pode ter vários comentários, com o nome de quem escreveu.
          </li>
          <li>
            No Dashboard, use <strong>Novo comentário</strong>, escolha <strong>Mês</strong> ou{" "}
            <strong>Semana</strong> e filtre por Todos, Mês ou Semanas. O menu ⋮ edita ou exclui.
          </li>
          <li>Em Orçamento e na Projeção também dá para comentar o mês (bom para planos, como &quot;março: IPVA&quot;).</li>
          <li>O Muse também lê e escreve comentários.</li>
        </Bullets>
      </HelpSection>

      <HelpSection id="metas" icon={Target} title="Metas" summary="Juntar dinheiro para um objetivo">
        <Bullets>
          <li>Crie uma meta com valor alvo, quanto já tem e, se quiser, um prazo.</li>
          <li>
            O progresso é atualizado por você: edite a meta e ajuste o <strong>Valor Atual</strong> quando guardar
            dinheiro. Os lançamentos não alteram as metas.
          </li>
          <li>
            Metas com prazo em até 7 dias ficam como <strong>Urgente</strong>; depois do prazo, como{" "}
            <strong>Vencida</strong>.
          </li>
        </Bullets>
      </HelpSection>

      <HelpSection id="notificacoes" icon={Bell} title="Notificações e app no celular" summary="Alertas, resumo da semana e instalar o app">
        <Steps>
          <li>
            Em <L href="/settings">Configurações → Notificações no celular</L>, toque em{" "}
            <strong>Ativar neste aparelho</strong> e permita as notificações. Use <strong>Testar</strong> para
            conferir.
          </li>
          <li>
            Escolha o que cada aparelho recebe: <strong>Alertas de orçamento</strong>, <strong>Resumo da
            semana</strong> (domingo às 19h) e <strong>Lançamentos pelo Muse</strong>.
          </li>
          <li>
            No celular, <strong>Instalar app</strong> coloca o Finplanix na tela inicial, como um aplicativo.
          </li>
        </Steps>
        <Tip>Ative em cada aparelho que você usa: a permissão é por aparelho e por navegador.</Tip>
      </HelpSection>

      <HelpSection id="conta" icon={ShieldCheck} title="Conta e segurança" summary="Perfil, senha, saldo, feedback e privacidade">
        <Bullets>
          <li>
            Em <L href="/settings">Configurações</L>: nome e email, <strong>Alterar senha</strong> (enviamos um link
            para o seu email) e <strong>Excluir conta</strong>, que apaga tudo e não pode ser desfeita.
          </li>
          <li>Novas contas precisam confirmar o email pelo link enviado no cadastro antes de entrar.</li>
          <li>Esqueceu a senha? Na tela de login, toque em &quot;Esqueceu a senha?&quot;.</li>
          <li>
            O botão de <strong>feedback</strong> no canto da tela manda um bug, uma sugestão ou um elogio direto para
            quem mantém o app.
          </li>
          <li>
            Veja como seus dados são usados na <L href="/privacidade">Política de privacidade</L>.
          </li>
        </Bullets>
      </HelpSection>

      <HelpSection id="duvidas" icon={CircleHelp} title="Dúvidas frequentes" summary="As perguntas que mais aparecem">
        <div className="space-y-3">
          <div>
            <p className="font-semibold">Por que minha compra apareceu no mês seguinte?</p>
            <p className="text-muted-foreground">
              Compras no crédito ficam no mês da fatura. Se você comprou depois do fechamento, ela vai para a fatura
              seguinte. A data real da compra continua guardada no lançamento.
            </p>
          </div>
          <div>
            <p className="font-semibold">Qual a diferença entre Pago e Pendente?</p>
            <p className="text-muted-foreground">
              Pendente é o que ainda não saiu da sua conta. Toda despesa nova começa pendente; marque como paga quando
              pagar, ou use &quot;Pagar fatura&quot; no cartão.
            </p>
          </div>
          <div>
            <p className="font-semibold">Saldo Atual é diferente de Resultado do Mês?</p>
            <p className="text-muted-foreground">
              Sim. Saldo Atual é quanto você tem hoje, a partir do saldo informado. Resultado do Mês é só receitas
              menos despesas daquele mês.
            </p>
          </div>
          <div>
            <p className="font-semibold">Lancei uma conta fixa com valor errado. Preciso corrigir mês a mês?</p>
            <p className="text-muted-foreground">
              Não: edite e escolha &quot;Esta e as próximas&quot; ou &quot;Todas&quot;.
            </p>
          </div>
          <div>
            <p className="font-semibold">Duas pessoas podem usar a mesma conta?</p>
            <p className="text-muted-foreground">
              Sim. Cada uma pode ter o próprio token do Muse, e os lançamentos e comentários ficam com o nome de quem
              fez.
            </p>
          </div>
        </div>
      </HelpSection>
    </div>
  );
}
