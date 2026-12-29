"use client";

import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BarChart3,
  Bell,
  Bot,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  FileDown,
  FileUp,
  MessageSquareText,
  PiggyBank,
  Pin,
  Receipt,
  Repeat,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Target,
  TrendingUp,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import { ThemeToggle } from "@/common/components/ThemeToggle";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/common/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";

export default function Home() {
  return (
    <div className="min-h-screen bg-white dark:bg-gray-950 text-gray-900 dark:text-white transition-colors">
      {/* ── Header ── */}
      <header className="sticky top-0 z-50 border-b border-gray-200 dark:border-white/5 bg-white/80 dark:bg-gray-950/80 backdrop-blur-lg">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Image src="/finplanix_name_icon.png" alt="Finplanix" width={180} height={40} className="h-14 w-auto" />
          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle className="size-9" />
            <Link
              href="/login"
              className="hidden sm:inline-flex rounded-lg px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 transition-colors hover:text-gray-900 dark:hover:text-white"
            >
              Entrar
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-indigo-600/25 transition-all hover:bg-indigo-500 hover:shadow-indigo-500/30"
            >
              Criar conta
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* ── Hero ── */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 -z-10">
            <div className="absolute left-1/2 top-0 h-[700px] w-[700px] -translate-x-1/2 -translate-y-1/3 rounded-full bg-indigo-500/8 blur-3xl" />
            <div className="absolute right-0 top-1/2 h-[500px] w-[500px] rounded-full bg-blue-500/5 blur-3xl" />
            <div className="absolute left-0 bottom-0 h-[300px] w-[300px] rounded-full bg-purple-500/5 blur-3xl" />
          </div>

          <div className="mx-auto max-w-6xl px-4 py-20 text-center sm:px-6 sm:py-28 lg:py-36">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-500/20 bg-indigo-500/10 px-4 py-1.5 text-sm font-medium text-indigo-600 dark:text-indigo-300">
              <Zap className="h-3.5 w-3.5" />
              Agora com lançamentos pelo WhatsApp
            </div>

            <h1 className="mx-auto max-w-4xl text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
              Seu controle financeiro{" "}
              <span className="bg-gradient-to-r from-indigo-500 to-blue-500 bg-clip-text text-transparent">
                sem planilhas
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-lg text-gray-500 dark:text-gray-400 sm:text-xl leading-relaxed">
              Lance gastos conversando no WhatsApp, saiba quanto pagar até cada
              vencimento e veja como ficam os próximos meses &mdash; para você ou
              para a família toda.
            </p>

            <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
              <Link
                href="/register"
                className="group inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-8 py-4 text-lg font-semibold text-white shadow-xl shadow-indigo-600/25 transition-all hover:bg-indigo-500 hover:shadow-indigo-500/30 hover:scale-[1.02]"
              >
                Começar grátis
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-white/10 px-8 py-4 text-lg font-medium text-gray-600 dark:text-gray-300 transition-all hover:border-gray-300 dark:hover:border-white/20 hover:bg-gray-50 dark:hover:bg-white/5"
              >
                Já tenho conta
              </Link>
            </div>

            {/* Mini stats */}
            <div className="mt-16 flex flex-wrap items-center justify-center gap-8 sm:gap-12 text-sm text-gray-400 dark:text-gray-500">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                <span>100% gratuito</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                <span>Sem cartão de crédito</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                <span>Sem anúncios</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                <span>Dados seguros</span>
              </div>
            </div>
          </div>
        </section>

        {/* ── App Screenshots ── */}
        <section className="border-t border-gray-200 dark:border-white/5 bg-gray-50 dark:bg-gray-900/50">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <div className="mb-14 text-center">
              <h2 className="text-3xl font-bold sm:text-4xl">
                Veja o app em{" "}
                <span className="text-indigo-500 dark:text-indigo-400">ação</span>
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-gray-500 dark:text-gray-400">
                Interface moderna e intuitiva para você ter controle total das suas finanças
              </p>
            </div>

            <Carousel
              opts={{ align: "start", loop: true }}
              plugins={[
                Autoplay({ delay: 4000, stopOnInteraction: true }),
              ]}
              className="w-full"
            >
              <CarouselContent className="-ml-4">
                {[
                  {
                    src: "/screenshots/dashboard.png",
                    alt: "Visão geral das finanças",
                    label: "Dashboard",
                  },
                  {
                    src: "/screenshots/transactions.png",
                    alt: "Controle de receitas e despesas",
                    label: "Transações",
                  },
                  {
                    src: "/screenshots/categories.png",
                    alt: "Organização personalizada",
                    label: "Categorias",
                  },
                  {
                    src: "/screenshots/goals.png",
                    alt: "Acompanhamento de objetivos",
                    label: "Metas",
                  },
                ].map((screenshot) => (
                  <CarouselItem key={screenshot.label} className="pl-4 basis-full">
                    <div className="group relative overflow-hidden rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-gray-900/80 shadow-lg shadow-black/5 dark:shadow-black/30 transition-all duration-300 hover:shadow-2xl hover:shadow-indigo-500/10 hover:border-indigo-500/20">
                      <div className="overflow-hidden rounded-t-2xl">
                        <Image
                          src={screenshot.src}
                          alt={screenshot.alt}
                          width={1920}
                          height={1080}
                          className="w-full h-auto transition-transform duration-500 group-hover:scale-[1.02]"
                        />
                      </div>
                      <div className="px-6 py-5">
                        <p className="text-base font-semibold text-gray-700 dark:text-gray-200">
                          {screenshot.label}
                        </p>
                        <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                          {screenshot.alt}
                        </p>
                      </div>
                    </div>
                  </CarouselItem>
                ))}
              </CarouselContent>
              <div className="flex items-center justify-center gap-2 mt-6">
                <CarouselPrevious className="static translate-y-0 h-10 w-10 rounded-full border border-gray-200 dark:border-white/10 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800" />
                <CarouselNext className="static translate-y-0 h-10 w-10 rounded-full border border-gray-200 dark:border-white/10 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800" />
              </div>
            </Carousel>
          </div>
        </section>

        {/* ── Muse ── */}
        <section className="border-t border-gray-200 dark:border-white/5">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-2">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-violet-500/10 px-3 py-1 text-sm font-medium text-violet-600 dark:text-violet-300">
                <Bot className="h-3.5 w-3.5" />
                Integração com o Muse
              </div>
              <h2 className="text-3xl font-bold sm:text-4xl">
                Gastou? É só{" "}
                <span className="text-indigo-500 dark:text-indigo-400">mandar no WhatsApp</span>
              </h2>
              <p className="mt-4 text-gray-500 dark:text-gray-400 leading-relaxed">
                Conecte o Muse, o assistente de IA da Meta no WhatsApp, e escreva do seu jeito. O Finplanix
                entende valor, categoria, cartão e parcelas, coloca a compra na fatura certa e avisa no celular de
                quem divide a conta com você.
              </p>
              <ul className="mt-6 space-y-3 text-sm">
                {[
                  "Lance, consulte, corrija e exclua sem abrir o app",
                  "Pergunte quanto gastou ou o que falta pagar até dia 10",
                  "Ensine uma vez: \u201cBourbon é Mercado\u201d vale para sempre",
                  "Cada pessoa com o próprio acesso, e cada lançamento com o nome de quem fez",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    <span className="text-gray-600 dark:text-gray-300">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Illustrative conversation */}
            <div className="mx-auto w-full max-w-sm rounded-3xl border border-gray-200 dark:border-white/10 bg-[#efeae2] dark:bg-[#0b141a] p-4 shadow-2xl shadow-indigo-500/10">
              <div className="mb-4 flex items-center gap-3 border-b border-black/5 dark:border-white/10 pb-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-500">
                  <Bot className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">Muse</p>
                  <p className="text-xs text-gray-500">conectado ao Finplanix</p>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                {[
                  { me: true, text: "gastei 52,90 no mercado no nubank" },
                  { me: false, text: "Lancei R$ 52,90 em Mercado, no Nubank (fatura de janeiro). ✅" },
                  { me: true, text: "comprei uma tv de 2.400 em 10x no inter" },
                  { me: false, text: "Pronto: 10x de R$ 240,00 em Eletrônicos, no Inter, de fevereiro a novembro." },
                  { me: true, text: "o que tenho pra pagar até dia 10?" },
                  { me: false, text: "Até dia 10: R$ 1.874,30 — fatura Nubank (dia 5) e internet (dia 10)." },
                ].map((m, i) => (
                  <div key={i} className={`flex ${m.me ? "justify-end" : "justify-start"}`}>
                    <p
                      className={`max-w-[85%] rounded-lg px-3 py-2 shadow-sm ${
                        m.me
                          ? "bg-[#d9fdd3] text-gray-900 dark:bg-[#005c4b] dark:text-white"
                          : "bg-white text-gray-900 dark:bg-[#202c33] dark:text-white"
                      }`}
                    >
                      {m.text}
                    </p>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-center text-[11px] text-gray-500">Conversa ilustrativa</p>
            </div>
          </div>
        </section>

        {/* ── Features Grid ── */}
        <section className="border-t border-gray-200 dark:border-white/5">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <div className="mb-14 text-center">
              <h2 className="text-3xl font-bold sm:text-4xl">
                Tudo que você precisa para{" "}
                <span className="text-indigo-500 dark:text-indigo-400">organizar suas finanças</span>
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-gray-500 dark:text-gray-400">
                Funcionalidades completas pensadas para simplificar o controle do seu dinheiro
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: BarChart3,
                  title: "Dashboard do mês",
                  description:
                    "Receitas, despesas, pago e pendente em cards que abrem os lançamentos de cada um, mais gastos por categoria.",
                  color: "text-indigo-500 dark:text-indigo-400",
                  bg: "bg-indigo-500/10",
                },
                {
                  icon: CalendarClock,
                  title: "Contas a pagar",
                  description:
                    "Faturas, fixas e boletos por data de vencimento, com quanto pagar até cada dia e o que está atrasado.",
                  color: "text-rose-500 dark:text-rose-400",
                  bg: "bg-rose-500/10",
                },
                {
                  icon: TrendingUp,
                  title: "Projeção dos próximos meses",
                  description:
                    "Parcelas e fixas já comprometidas, estimativa dos gastos variáveis e o saldo previsto no fim de cada mês.",
                  color: "text-emerald-500 dark:text-emerald-400",
                  bg: "bg-emerald-500/10",
                },
                {
                  icon: CreditCard,
                  title: "Cartões e faturas",
                  description:
                    "Dia de fechamento e vencimento: cada compra cai na fatura certa, e você paga a fatura inteira com um toque.",
                  color: "text-violet-500 dark:text-violet-400",
                  bg: "bg-violet-500/10",
                },
                {
                  icon: PiggyBank,
                  title: "Orçamento com alertas",
                  description:
                    "Limite por categoria e aviso no celular quando chegar a 50%, 80% e 100% do orçamento.",
                  color: "text-amber-500 dark:text-amber-400",
                  bg: "bg-amber-500/10",
                },
                {
                  icon: Wallet,
                  title: "Transações completas",
                  description:
                    "Fixas, parceladas, estornos, filtros, ações em massa, importação de extratos e exportação em CSV e PDF.",
                  color: "text-blue-500 dark:text-blue-400",
                  bg: "bg-blue-500/10",
                },
                {
                  icon: MessageSquareText,
                  title: "Comentários",
                  description:
                    "Anote o que explica os números de um mês ou semana, como \u201cdezembro: presentes de Natal\u201d.",
                  color: "text-cyan-500 dark:text-cyan-400",
                  bg: "bg-cyan-500/10",
                },
                {
                  icon: Target,
                  title: "Metas",
                  description:
                    "Defina objetivos de economia, com prazo, e acompanhe quanto falta para chegar lá.",
                  color: "text-purple-500 dark:text-purple-400",
                  bg: "bg-purple-500/10",
                },
              ].map((feature) => (
                <div
                  key={feature.title}
                  className="group rounded-2xl border border-gray-200 dark:border-white/5 bg-white dark:bg-gray-900/80 p-6 transition-all duration-200 hover:border-gray-300 dark:hover:border-white/10 hover:shadow-lg hover:shadow-gray-200/50 dark:hover:shadow-none dark:hover:bg-gray-900"
                >
                  <div
                    className={`mb-4 inline-flex rounded-xl ${feature.bg} p-3 transition-transform duration-200 group-hover:scale-110`}
                  >
                    <feature.icon className={`h-6 w-6 ${feature.color}`} />
                  </div>
                  <h3 className="mb-2 text-lg font-semibold">{feature.title}</h3>
                  <p className="text-sm leading-relaxed text-gray-500 dark:text-gray-400">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Highlights / Capabilities ── */}
        <section className="border-t border-gray-200 dark:border-white/5">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <div className="mb-14 text-center">
              <h2 className="text-3xl font-bold sm:text-4xl">
                Recursos que fazem a{" "}
                <span className="text-indigo-500 dark:text-indigo-400">diferença</span>
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-gray-500 dark:text-gray-400">
                Detalhes pensados para tornar sua experiência mais completa
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { icon: Pin, label: "Despesas fixas", detail: "Repetem sozinhas todo mês" },
                { icon: Receipt, label: "Parcelas", detail: "Uma por mês, na fatura certa" },
                { icon: RotateCcw, label: "Estornos", detail: "Reduzem o gasto, não viram receita" },
                { icon: Repeat, label: "Recorrências", detail: "O app sugere o que tornar fixo" },
                { icon: FileUp, label: "Importar extratos", detail: "CSV ou PDF de 8 bancos" },
                { icon: FileDown, label: "Exportar CSV e PDF", detail: "Relatórios para download" },
                { icon: Bell, label: "Notificações", detail: "Alertas e resumo da semana" },
                { icon: Smartphone, label: "Instale no celular", detail: "Funciona como um app" },
                { icon: Users, label: "Para a família", detail: "Cada lançamento com o autor" },
                { icon: CheckCircle2, label: "Pago e pendente", detail: "Saiba o que já saiu da conta" },
                { icon: ShieldCheck, label: "Conta protegida", detail: "Email confirmado e senha segura" },
                { icon: Bot, label: "Ajuda passo a passo", detail: "Guia de cada tela e do Muse" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-start gap-3 rounded-xl border border-gray-200 dark:border-white/5 bg-white dark:bg-gray-900/50 p-4 transition-colors hover:bg-gray-50 dark:hover:bg-gray-900"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10">
                    <item.icon className="h-5 w-5 text-indigo-500 dark:text-indigo-400" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{item.label}</p>
                    <p className="text-xs text-gray-400 dark:text-gray-500">{item.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── How it works ── */}
        <section className="border-t border-gray-200 dark:border-white/5 bg-gray-50 dark:bg-gray-900/50">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <div className="mb-14 text-center">
              <h2 className="text-3xl font-bold sm:text-4xl">
                Comece em{" "}
                <span className="text-indigo-500 dark:text-indigo-400">3 passos</span>
              </h2>
            </div>

            <div className="grid gap-8 sm:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Crie sua conta",
                  description:
                    "Cadastro gratuito: confirme o email e pronto.",
                },
                {
                  step: "02",
                  title: "Informe saldo e cartões",
                  description:
                    "Com o saldo e o fechamento de cada cartão, o app calcula faturas, vencimentos e projeção.",
                },
                {
                  step: "03",
                  title: "Lance do seu jeito",
                  description:
                    "Pelo app ou mandando mensagem para o Muse no WhatsApp.",
                },
              ].map((item, i) => (
                <div key={item.step} className="relative text-center">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-xl font-bold text-white shadow-lg shadow-indigo-600/25">
                    {item.step}
                  </div>
                  <h3 className="mb-2 text-lg font-semibold">{item.title}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                    {item.description}
                  </p>
                  {i < 2 && (
                    <ChevronRight className="absolute right-0 top-5 hidden h-6 w-6 text-gray-300 dark:text-gray-700 sm:block -translate-x-1/2 lg:translate-x-0" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="border-t border-gray-200 dark:border-white/5">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
            <div className="relative overflow-hidden rounded-2xl border border-gray-200 dark:border-white/5 bg-gradient-to-br from-indigo-600/10 dark:from-indigo-600/20 via-white dark:via-gray-900 to-blue-600/10 dark:to-blue-600/20 p-8 text-center sm:p-16">
              <div className="absolute -right-20 -top-20 h-60 w-60 rounded-full bg-indigo-500/10 blur-3xl" />
              <div className="absolute -left-20 -bottom-20 h-60 w-60 rounded-full bg-blue-500/10 blur-3xl" />

              <div className="relative">
                <h2 className="text-3xl font-bold sm:text-4xl">
                  Pronto para organizar suas finanças?
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-gray-500 dark:text-gray-400">
                  Crie sua conta gratuitamente e comece a ter controle total sobre
                  o seu dinheiro hoje mesmo.
                </p>
                <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
                  <Link
                    href="/register"
                    className="group inline-flex items-center gap-2 rounded-xl bg-indigo-600 dark:bg-white px-8 py-4 text-lg font-semibold text-white dark:text-gray-900 transition-all hover:bg-indigo-500 dark:hover:bg-gray-100 hover:scale-[1.02]"
                  >
                    Criar conta grátis
                    <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                  <Link
                    href="/login"
                    className="text-sm font-medium text-gray-500 dark:text-gray-400 transition-colors hover:text-gray-900 dark:hover:text-white"
                  >
                    Já tenho uma conta &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-gray-200 dark:border-white/5">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
            <div className="flex items-center gap-2">
              <Image src="/finplanix_name_icon.png" alt="Finplanix" width={160} height={40} className="h-10 w-auto" />
            </div>
            <div className="flex flex-col items-center gap-1 sm:items-end">
              <Link
                href="/privacidade"
                className="text-sm text-gray-500 dark:text-gray-400 transition-colors hover:text-gray-900 dark:hover:text-white"
              >
                Política de privacidade
              </Link>
              <p className="text-sm text-gray-400 dark:text-gray-500">
                &copy; 2026 Finplanix. Feito com Next.js, TypeScript e Tailwind CSS.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
