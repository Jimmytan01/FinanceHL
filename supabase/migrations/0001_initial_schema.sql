-- ============================================================================
-- HL Sales & Receivables Management App — Initial schema
-- ----------------------------------------------------------------------------
-- Single-user internal app. Auth is handled by Supabase Auth (no custom users
-- table). The single account is created manually in the Supabase Dashboard.
-- All RLS policies simply require an authenticated session (auth.uid()).
--
-- Money columns use numeric(14,2) (IDR, no tax/PPN). Discounted prices are
-- rounded to whole rupiah by the application before being stored.
--
-- Design notes:
--   * Soft-deletes via `deleted_at` on customers / products / transactions.
--   * transaction_items snapshot the product name, type, base/modal price, and
--     applied discount steps at sale time, so historical bons stay correct even
--     if the product or the customer's discount set later changes.
--   * transactions store denormalised totals (omzet, laba, amount_owed) that the
--     app recomputes from its items on every create/edit.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Shared trigger: keep updated_at fresh
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- customers
-- ---------------------------------------------------------------------------
create table if not exists public.customers (
  id              uuid primary key default gen_random_uuid(),
  nama            text not null check (length(btrim(nama)) > 0),
  bonus_threshold numeric(14,2) not null default 0 check (bonus_threshold >= 0),
  deleted_at      timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists customers_active_idx
  on public.customers (nama) where deleted_at is null;

create trigger customers_set_updated_at
  before update on public.customers
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- discount_steps  (ordered % steps per customer per product type)
-- ---------------------------------------------------------------------------
create table if not exists public.discount_steps (
  id           uuid primary key default gen_random_uuid(),
  customer_id  uuid not null references public.customers (id) on delete cascade,
  product_type text not null check (product_type in ('LM', 'BR')),
  step_order   integer not null check (step_order >= 0),
  percentage   numeric(5,2) not null check (percentage >= 0 and percentage <= 100),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (customer_id, product_type, step_order)
);

create index if not exists discount_steps_customer_type_idx
  on public.discount_steps (customer_id, product_type, step_order);

create trigger discount_steps_set_updated_at
  before update on public.discount_steps
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- products
-- ---------------------------------------------------------------------------
create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  nama        text not null check (length(btrim(nama)) > 0),
  harga_modal numeric(14,2) not null check (harga_modal >= 0),
  harga_base  numeric(14,2) not null check (harga_base >= 0),
  tipe        text not null check (tipe in ('LM', 'BR')),
  deleted_at  timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists products_active_idx
  on public.products (tipe, nama) where deleted_at is null;

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- transactions  (Bon)
-- ---------------------------------------------------------------------------
create table if not exists public.transactions (
  id           uuid primary key default gen_random_uuid(),
  nomor_bon    text not null check (length(btrim(nomor_bon)) > 0),
  tanggal      date not null default current_date,
  customer_id  uuid not null references public.customers (id),
  ongkir       numeric(14,2) not null default 0 check (ongkir >= 0),
  deskripsi    text,
  is_bonus     boolean not null default false,
  status       text not null default 'Piutang' check (status in ('Piutang', 'Lunas')),
  payment_date date,
  -- denormalised totals, recomputed from transaction_items on every write
  omzet        numeric(14,2) not null default 0,
  laba         numeric(14,2) not null default 0,
  amount_owed  numeric(14,2) not null default 0,
  deleted_at   timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  -- a Lunas transaction must carry the payment date
  constraint transactions_payment_date_when_lunas
    check (status <> 'Lunas' or payment_date is not null)
);

-- Nomor Bon is unique among non-deleted transactions (AC-4.2 / D7).
create unique index if not exists transactions_nomor_bon_unique
  on public.transactions (nomor_bon) where deleted_at is null;

create index if not exists transactions_customer_idx
  on public.transactions (customer_id) where deleted_at is null;
create index if not exists transactions_status_idx
  on public.transactions (status) where deleted_at is null;
create index if not exists transactions_tanggal_idx
  on public.transactions (tanggal) where deleted_at is null;

create trigger transactions_set_updated_at
  before update on public.transactions
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- transaction_items  (line items, with sale-time snapshots)
-- ---------------------------------------------------------------------------
create table if not exists public.transaction_items (
  id                    uuid primary key default gen_random_uuid(),
  transaction_id        uuid not null references public.transactions (id) on delete cascade,
  product_id            uuid references public.products (id),
  product_nama          text not null,
  product_tipe          text not null check (product_tipe in ('LM', 'BR')),
  quantity              integer not null check (quantity >= 1),
  harga_base            numeric(14,2) not null check (harga_base >= 0),
  harga_modal           numeric(14,2) not null check (harga_modal >= 0),
  discount_steps        numeric(5,2)[] not null default '{}',
  discounted_unit_price numeric(14,2) not null check (discounted_unit_price >= 0),
  is_bonus_line         boolean not null default false,
  -- 0 for bonus lines (free: no omzet, no profit impact — AC-5.7)
  line_omzet            numeric(14,2) not null default 0 check (line_omzet >= 0),
  line_laba             numeric(14,2) not null default 0,
  created_at            timestamptz not null default now()
);

create index if not exists transaction_items_transaction_idx
  on public.transaction_items (transaction_id);

-- ---------------------------------------------------------------------------
-- bonus_grants  (tracks bonuses already consumed per customer)
-- ---------------------------------------------------------------------------
create table if not exists public.bonus_grants (
  id                 uuid primary key default gen_random_uuid(),
  customer_id        uuid not null references public.customers (id),
  transaction_id     uuid references public.transactions (id) on delete set null,
  bonuses_count      integer not null check (bonuses_count >= 1),
  threshold_snapshot numeric(14,2) not null check (threshold_snapshot > 0),
  amount_consumed    numeric(14,2) not null check (amount_consumed >= 0),
  granted_at         timestamptz not null default now(),
  created_at         timestamptz not null default now()
);

create index if not exists bonus_grants_customer_idx
  on public.bonus_grants (customer_id);

-- ---------------------------------------------------------------------------
-- settlements  (audit log of payment events; one row per settled transaction)
-- ---------------------------------------------------------------------------
create table if not exists public.settlements (
  id             uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions (id) on delete cascade,
  payment_date   date not null,
  scope          text not null default 'single' check (scope in ('single', 'month')),
  created_at     timestamptz not null default now()
);

create index if not exists settlements_transaction_idx
  on public.settlements (transaction_id);

-- ============================================================================
-- Row Level Security
-- Single-user app: any authenticated session has full access. Anonymous /
-- unauthenticated requests are denied.
-- ============================================================================
alter table public.customers         enable row level security;
alter table public.discount_steps    enable row level security;
alter table public.products          enable row level security;
alter table public.transactions      enable row level security;
alter table public.transaction_items enable row level security;
alter table public.bonus_grants      enable row level security;
alter table public.settlements       enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array[
    'customers', 'discount_steps', 'products', 'transactions',
    'transaction_items', 'bonus_grants', 'settlements'
  ]
  loop
    execute format(
      'create policy %I on public.%I for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);',
      t || '_authenticated_all', t
    );
  end loop;
end;
$$;
