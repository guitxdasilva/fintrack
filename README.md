# 💰 Finplanix — Dashboard Financeiro Pessoal

<p align="center">
  <strong>Controle suas finanças com dashboard interativo, gráficos, categorias, orçamento e metas.</strong>
</p>

<p align="center">
  <a href="https://github.com/guitxdasilva/fintrack/actions/workflows/ci.yml"><img src="https://github.com/guitxdasilva/fintrack/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/Next.js-16-black?logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind" />
  <img src="https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white" alt="Prisma" />
  <img src="https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL" />
</p>

---

## ✨ Funcionalidades

| Feature | Descrição |
|---------|-----------|
| 🔐 **Autenticação** | Login com NextAuth.js (JWT + Credentials), confirmação de email no cadastro e recuperação de senha por link seguro |
| 📊 **Dashboard** | Resumo do mês em cards clicáveis (receitas, despesas, pago, pendente), contas a vencer, gastos por categoria e comentários |
| 💸 **Transações** | CRUD com filtros, busca, parcelas, despesas fixas, estornos, duplicação em massa e exportação CSV/PDF |
| 📥 **Importação de Extratos** | CSV ou PDF do Nubank, Inter e genérico, com categoria sugerida pela descrição |
| 💳 **Cartões e Faturas** | Dia de fechamento e vencimento, fatura do mês e pagamento da fatura inteira com um clique |
| 📅 **Contas a Pagar** | Quanto pagar até cada vencimento: faturas e despesas fixas por data |
| 📈 **Projeção** | Próximos meses com o que já está comprometido (parcelas e fixas), estimativas e saldo previsto |
| 🐷 **Orçamento** | Limite por categoria com progresso e alertas por notificação ao chegar em 50%, 80% e 100% |
| 💬 **Comentários** | Observações por mês ou semana ("dezembro: presentes de Natal"), com autor |
| 🔁 **Recorrências** | Detecta gastos que se repetem e sugere cadastrá-los como fixos |
| 🤖 **Integração com o Muse** | API para o assistente Muse (WhatsApp) lançar, consultar, corrigir e resumir gastos, com um token por pessoa |
| 🔔 **Notificações Push** | Web Push para alertas de orçamento, resumo semanal e lançamentos feitos pelo Muse |
| 🎯 **Metas** | Acompanhamento de progresso com status automático |
| 🌙 **Dark Mode e Mobile** | Tema claro/escuro e layout pensado para o celular |

## 🛠️ Tech Stack

| Camada | Tecnologias |
|--------|-------------|
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4 |
| **Componentes** | shadcn/ui (new-york), Recharts, driver.js |
| **Backend** | Next.js API Routes, Zod validation |
| **Banco de Dados** | PostgreSQL (Neon) com Prisma ORM v7 |
| **Autenticação** | NextAuth.js v5 (beta) |
| **PDF** | PDFKit (exportação), pdf-parse (importação) |
| **Email** | Nodemailer 7 + Gmail SMTP |
| **Testes** | Vitest + GitHub Actions (lint, typecheck, testes em UTC e America/Sao_Paulo, build) |
| **Deploy** | Vercel |

## 🧭 Arquitetura

O código é organizado **por domínio**: cada área do negócio guarda, numa mesma pasta, as telas, os hooks, as regras e o acesso a dados. As regras financeiras ficam em funções puras (`domain/`), sem banco, e são cobertas por testes unitários rodando em UTC e em `America/Sao_Paulo`.

```
src/
├── app/                  # Rotas (páginas e API) — finas: validam, autenticam e chamam o módulo
├── modules/
│   ├── transactions/     # Lançamentos, parcelas, séries fixas, estornos e importação de extratos
│   │   ├── components/   #   UI
│   │   ├── hooks/        #   TanStack Query
│   │   ├── domain/       #   Regras puras + testes (refunds, series, schedule, build)
│   │   └── import/       #   Parsers Nubank, Inter e genérico
│   ├── cards/            # Faturas e dia de fechamento (domain/invoice)
│   ├── bills/            # Contas a pagar por vencimento (domain + server)
│   ├── projection/       # Projeção e compromissos futuros
│   ├── budget/ balance/ notes/ recurrence/ categories/ goals/
│   ├── quick-entry/      # Interpretação de texto livre ("mercado 52,90 nubank")
│   ├── muse/             # API do assistente Muse (token por pessoa)
│   ├── notifications/    # Web Push: alertas de orçamento e resumo semanal
│   ├── auth/             # NextAuth, confirmação de email, tokens e templates de email
│   └── dashboard/ feedback/ whatsapp/
├── lib/                  # Base compartilhada: prisma, dates, money, mailer, rate-limit
├── common/               # UI genérica (shadcn/ui, layout, hooks)
└── types/
```

Decisões que valem para o projeto inteiro (datas de calendário às 12:00 UTC, soma de dinheiro com arredondamento em centavos, estornos que reduzem gasto em vez de contar como receita, compra no cartão datada no mês da fatura) estão documentadas em [AGENTS.md](AGENTS.md).

## 🤖 Desenvolvimento com agentes de IA

O repositório é preparado para trabalhar com agentes de código:

- **[AGENTS.md](AGENTS.md)** — guia do projeto para qualquer agente: comandos, estrutura, regras de domínio, fluxo de migração e segurança.
- **[CLAUDE.md](CLAUDE.md)** — configuração do Claude Code, que importa o AGENTS.md.
- **[.claude/agents/](.claude/agents/)** — agentes especializados:

| Agente | Papel |
|--------|-------|
| `code-reviewer` | Revisa o diff atrás de bugs e de quebras das regras de domínio (datas, dinheiro, estornos, faturas) |
| `migration-guard` | Escreve migrações Prisma à mão e garante a ordem segura: migrar produção, verificar, só então publicar |
| `domain-tester` | Escreve testes Vitest para as regras em `modules/*/domain`, cobrindo fuso horário e arredondamento |

## ⚡ Como Rodar

### Pré-requisitos

- Node.js 22+
- PostgreSQL (ou conta no [Neon](https://neon.tech))

### Setup

```bash
# Clone o repositório
git clone https://github.com/guitxdasilva/fintrack.git
cd fintrack

# Instale as dependências
npm install

# Configure as variáveis de ambiente
cp .env.example .env
```

### Variáveis de Ambiente

```env
# DATABASE
DATABASE_URL="postgresql://user:password@localhost:5432/finplanix?schema=public"

# NEXTAUTH
NEXTAUTH_SECRET="sua-chave-secreta-aqui"
NEXTAUTH_URL="http://localhost:3000"
AUTH_TRUST_HOST=true
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# EMAIL (Gmail SMTP — confirmação de cadastro e recuperação de senha)
SMTP_EMAIL="seu-email@gmail.com"
SMTP_PASSWORD="sua-app-password-gmail"
```

### Rodando

```bash
# Gere o Prisma Client
npx prisma generate

# Rode as migrations
npx prisma migrate dev

# (Opcional) Conta demo com alguns meses de dados — só roda em banco local
# Login: demo@finplanix.app / demo12345
npm run seed

# Inicie o servidor de desenvolvimento
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000).

## 📦 Scripts

| Comando | Descrição |
|---------|-----------|
| `npm run dev` | Servidor de desenvolvimento (Turbopack) |
| `npm run build` | Build de produção |
| `npm start` | Servidor de produção |
| `npm test` | Roda os testes (Vitest) |
| `npm run test:watch` | Testes em modo watch |
| `npm run typecheck` | Checagem de tipos (tsc) |
| `npm run test:e2e` | Testes E2E (Playwright) contra um banco local descartável |
| `npm run lint` | ESLint |
| `npx prisma studio` | Interface visual do banco de dados |
| `npx prisma migrate dev` | Executar migrations |
| `npm run seed` | Conta demo (só em banco local): demo@finplanix.app / demo12345 |

## 🧪 Testes E2E

Os testes de ponta a ponta rodam o build de produção contra um **banco local descartável** — o setup apaga tudo nele, e recusa qualquer host que não seja `localhost`.

```bash
# Postgres local para os testes (ou use E2E_DATABASE_URL para apontar outro banco local)
createdb -h localhost -p 54329 -U postgres fintrack_e2e
DATABASE_URL="postgresql://postgres@localhost:54329/fintrack_e2e" npx prisma migrate deploy

npm run build
npm run test:e2e
```

No CI, um serviço Postgres é criado a cada execução.

## 📄 Licença

MIT

---

Feito por [Guilherme da Silva](https://github.com/guitxdasilva)
