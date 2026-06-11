# HL — Sales & Receivables Management App

Internal single-user web app for the business **HL** to manage Customers,
Products, Transactions (Bon), Receivables (Piutang), Bonuses, and Reporting.

- **Framework:** Next.js 14 (App Router, TypeScript)
- **Styling:** Tailwind CSS
- **Database + Auth:** Supabase (PostgreSQL + Supabase Auth)
- **Deployment:** Vercel
- **Currency:** IDR (Rp) only, no tax/PPN

## Domain rules (single source of truth)

- **Cash basis** — omzet, laba, and bonus eligibility are recognised only when a
  transaction is `Lunas` (paid).
- **Cascading discounts** — discount steps are applied sequentially, not summed:
  `B × (1 − d1/100) × (1 − d2/100) × …`. Each customer has a separate ordered
  discount set per product type (LM / BR).
- **Ongkir (shipping)** is pass-through: added to the amount owed but excluded
  from omzet and laba.
- `Omzet = discounted price × qty` (shipping excluded)
- `Laba = (discounted price − harga modal) × qty`
- `Amount owed (Piutang) = omzet + ongkir`
- **Bonuses** — `bonuses available = floor(Σ paid omzet / threshold) − bonuses granted`.
  Bonus lines are free (0 omzet, 0 profit) and excluded from revenue totals.
- All deletes are **soft-deletes** (hidden from new selections, history kept).
- **Nomor Bon** must be unique.

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in your Supabase URL + anon key
npm run dev
```

See [`SETUP.md`](./SETUP.md) for full Supabase configuration (running the
migration, creating the single user account, and getting your API keys).

## Project structure

```
app/                    Next.js App Router pages & layouts
lib/supabase/           Supabase client helpers (browser + server)
types/database.ts       TypeScript types mirroring the DB schema
supabase/migrations/    SQL migrations (run these in the Supabase SQL editor)
```

## Build status / phases

This app is being built in phases. **Phase 1 (project setup & database schema)**
is complete; subsequent phases add auth, customers, products, transactions,
bonuses, the customer detail page, reporting, and UI polish.
