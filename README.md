# HL Sales & Receivables Management App

Internal single-user web app for **HL** to manage customers, products,
transactions/bon, receivables/piutang, bonuses, customer settlement, and
monthly reports.

## Tech Stack

- Next.js 14 App Router
- TypeScript strict mode
- Tailwind CSS
- Supabase Auth + PostgreSQL
- Vitest for calculation/validation tests

## Business Rules

- Currency is IDR only. No tax/PPN.
- `jt` means juta, or 1,000,000.
- Accounting is cash basis:
  - omzet, laba, and bonus eligibility count only when bon status is `Lunas`.
- Discounts are cascading, not summed:
  - `B x (1 - d1/100) x (1 - d2/100) x ...`
  - Example: `100` with `[20, 20, 10]` becomes `57.6`, not `50`.
- Customers have separate discount steps for `LM` and `BR`.
- Ongkir is pass-through:
  - included in amount owed
  - excluded from omzet and laba
- Omzet = discounted price x qty.
- Laba HL = (discounted price - harga modal) x qty.
- Amount owed/piutang = omzet + ongkir.
- Bonus accumulator = paid non-bonus omzet per customer.
- Bonus available = `floor(accumulator / threshold) - bonuses already granted`.
- Bonus bon items are free:
  - 0 omzet
  - 0 laba
  - excluded from revenue totals
- Deletes are soft deletes via `deleted_at`.
- `nomor_bon` must be unique among non-deleted transactions.

## Implemented Features

- Supabase login/logout, protected routes, session persistence.
- Dashboard with:
  - total piutang
  - omzet bulan ini
  - laba bulan ini
  - customer with available bonus
- Customer management:
  - list/search/create/edit/delete
  - LM and BR discount steps
  - bonus threshold
  - customer detail monthly view
  - single-bon and monthly settlement
  - customer PDF export
- Product management:
  - list/create/edit/delete
  - filter by `LM` / `BR`
  - harga modal and harga base
- Transaction/Bon management:
  - list/filter/create/edit/detail
  - multi-line items
  - server-side discount/profit calculation
  - `Piutang` / `Lunas` status
  - bonus bon support
- Bonus management:
  - eligible customer list
  - create bonus bon flow
  - bonus grant tracking
- Reports:
  - month/year filter
  - overall recap
  - per-customer recap
  - per-product-type recap
  - PDF export
- UI polish:
  - large readable text
  - desktop sidebar
  - mobile bottom navigation
  - loading/error states
  - confirmation before destructive actions

## Main Routes

- `/login`
- `/dashboard`
- `/customers`
- `/customers/new`
- `/customers/[id]`
- `/customers/[id]/edit`
- `/products`
- `/products/new`
- `/products/[id]/edit`
- `/transactions`
- `/transactions/new`
- `/transactions/[id]`
- `/transactions/[id]/edit`
- `/bonuses`
- `/reports`
- `/reports/pdf`

## Setup

Install dependencies:

```bash
npm install
```

Create `.env.local` or `.env` in the project root:

```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Run the SQL migration in Supabase SQL Editor:

```text
supabase/migrations/0001_initial_schema.sql
```

Create the single app user manually in Supabase Dashboard:

```text
Authentication -> Users -> Add user
```

Start development server:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

## Scripts

```bash
npm run dev      # local development
npm run build    # production build
npm run start    # start production server after build
npm run lint     # Next.js lint
npm run test     # Vitest tests
```

## Project Structure

```text
app/                         Next.js App Router routes
app/(protected)/             authenticated app pages
app/login/                   login page and auth action
components/app-shell.tsx     protected app layout shell
components/app-navigation.tsx desktop/mobile navigation
components/features/         feature-specific UI
components/ui/               reusable UI components
lib/finance/                 financial and report calculations
lib/supabase/                Supabase browser/server/middleware helpers
lib/validations/             Zod schemas and input parsers
types/                       application and database types
supabase/migrations/         SQL schema migration
```

## Middleware Layout

There are two middleware-related files by design:

- `middleware.ts`
  - Next.js root middleware entry point.
  - Required by Next.js at the project root.
- `lib/supabase/middleware.ts`
  - Supabase session refresh and auth redirect logic.

The root file delegates to the Supabase helper to keep auth logic isolated.

## Verification Status

Latest verified commands:

```bash
npm run test
npm run lint
npm run build
```
