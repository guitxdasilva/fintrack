# AGENTS.md

How this codebase is organized and the rules any coding agent (or person) should follow here.

Finplanix is a personal finance app built with Next.js 16 (App Router), React 19, TypeScript, Prisma 7 on PostgreSQL (Neon), NextAuth v5, TanStack Query, shadcn/ui and Tailwind v4. It is deployed on Vercel from `master`.

## Commands

| Task | Command |
|------|---------|
| Dev server | `npm run dev` |
| Lint | `npm run lint` |
| Types | `npm run typecheck` |
| Unit tests | `npm test` (CI also runs them with `TZ=America/Sao_Paulo`) |
| E2E | `npm run build && npm run test:e2e` (local throwaway database only) |
| Prisma client | `npx prisma generate` (output: `src/generated/prisma`, never edit it) |

A change is done when lint, typecheck and tests pass. Run the tests in both time zones when touching dates:
`npm test && TZ=America/Sao_Paulo npm test`.

## Layout: organized by domain

```
src/
  app/            Routes only. Pages compose module components; API routes validate,
                  authenticate and call module code. No business rules here.
  modules/<area>/ Everything about one area of the business:
    components/   React components (client)
    hooks/        TanStack Query hooks (client)
    lib/          Client-side helpers for that area's UI
    domain/       Pure business rules: no Prisma, no I/O, fully unit-tested
    server/       Server-only code: Prisma queries, integrations, side effects
    emails/       Email templates owned by the area
  lib/            Shared building blocks only: prisma, dates, money, mailer,
                  rate-limit, routes, api-client, query-keys, utils
  common/         Generic UI (shadcn/ui in common/components/ui, layout, shared hooks)
  types/          Types shared by client and server
```

Areas: `transactions` (including refunds, installments and fixed series, plus statement `import`), `cards` (invoices and closing days), `bills` (what is due by date), `budget`, `balance`, `projection` (future months and commitments), `notes` (period comments), `recurrence`, `categories`, `goals`, `quick-entry` (free-text parsing shared by Muse and WhatsApp), `muse` (Meta's Muse assistant API), `whatsapp` (hidden in the UI, code kept), `notifications` (web push), `auth`, `feedback`, `dashboard`.

Rules:
- New business logic goes in `modules/<area>/domain` as pure functions with tests in `domain/__tests__`. Keep Prisma out of `domain/`.
- Imports inside the same module are relative. Imports across modules or into `lib/` use `@/`.
- Prefer exporting only what other files use.

## Domain rules that are easy to get wrong

- **Calendar dates** are stored at 12:00 UTC. Use `src/lib/dates.ts` (`dateOnly`, `parseDateOnly`, `monthRange`). On the client, format with `formatDateOnly` (local). On the server, use `formatDateOnlyUTC`.
- **Money:** always sum and round with `roundMoney` / `sumMoney` from `src/lib/money.ts`. Never use raw float math for totals.
- **Refunds** are `INCOME` rows with `isRefund`. They lower spending and are never income. Every total goes through `spendingOf`, `incomeOf` and `totalSpending` in `modules/transactions/domain/refunds.ts`.
- **Card purchases** are dated on day 1 of their invoice month. `purchaseDate` keeps the real day.
- **Installments and fixed series** share an `installmentGroupId`. See `modules/transactions/domain/series.ts`.
- **API routes** follow the same pattern: `auth()`, then a zod schema, then the module call. Responses look like `{ data }` or `{ error }`, with error messages in Portuguese. The Muse routes use `withMuse` (bearer token) instead of a session.
- **Help page:** user-facing changes update `/help` (`src/modules/help`). New Muse routes also go into `muse-instructions.ts`; a test fails if a route is missing.
- **UI copy** is Brazilian Portuguese. Code, comments, commits and PRs are in English.

## Database migrations

Migrations are written by hand in `prisma/migrations/<timestamp>_<name>/migration.sql`. Production must get them before the code that needs them:

1. Edit `prisma/schema.prisma` and write the SQL. Backfill existing rows when a new column changes behavior.
2. `npx prisma validate && npx prisma generate`
3. `npx prisma migrate status`, then `npx prisma migrate deploy`. This is production, so it needs the owner's explicit approval.
4. Verify with `npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script`. It must print `-- This is an empty migration.`
5. Only then push. Vercel deploys `master`.

## Safety

- Never commit `.env` or secrets, and never print them. `.env` points at the production database.
- Commit, push and production database changes need the owner's explicit go-ahead.
- Treat production data as read-only unless asked. Wrap deletes in a transaction with guards.
