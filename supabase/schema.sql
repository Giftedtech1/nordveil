-- ============================================================================
-- Nordveil — Demo Banking Simulation
-- Database schema, RLS policies, and helper functions.
--
-- IMPORTANT: This schema powers a FICTIONAL demo/prototype only.
-- No real money, real accounts, or real customer data are ever involved.
--
-- Run this once in the Supabase SQL editor (or via `supabase db push`)
-- against a fresh Supabase project.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Extensions
-- ----------------------------------------------------------------------------
create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Tables
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default 'User',
  role text not null default 'customer' check (role in ('admin', 'customer')),
  phone text,
  avatar_color text not null default '#2850c2',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Demo user profiles only. No real customer data.';

create table if not exists public.demo_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  iban text not null unique,
  account_name text not null default 'Current Account',
  currency text not null default 'USD',
  balance numeric(14, 2) not null default 0,
  available_balance numeric(14, 2) not null default 0,
  withdrawal_error_message text default 'Withdrawals are currently unavailable for this account. Please contact support.',
  block_transfers boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.demo_accounts is 'Fictional simulated bank accounts. Not connected to any real ledger.';

create table if not exists public.demo_transactions (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.demo_accounts (id) on delete cascade,
  type text not null check (type in ('deposit', 'withdrawal', 'transfer', 'payment', 'refund')),
  status text not null default 'completed' check (status in ('pending', 'completed', 'failed')),
  amount numeric(14, 2) not null,
  description text not null default '',
  counterparty text,
  category text,
  transaction_date timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.demo_transactions is 'Simulated transactions only. amount is signed: positive = credit, negative = debit.';

create index if not exists demo_transactions_account_id_idx on public.demo_transactions (account_id);
create index if not exists demo_transactions_date_idx on public.demo_transactions (transaction_date desc);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.profiles (id) on delete set null,
  admin_name text,
  action text not null,
  target_table text not null,
  target_id uuid,
  target_label text,
  previous_value jsonb,
  new_value jsonb,
  created_at timestamptz not null default now()
);

comment on table public.audit_logs is 'Audit trail of admin actions on simulated data.';

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  message text not null,
  type text not null default 'info' check (type in ('info', 'success', 'warning', 'transaction')),
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_id_idx on public.notifications (user_id);

-- ----------------------------------------------------------------------------
-- updated_at maintenance
-- ----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_updated_at on public.profiles;
create trigger set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.demo_accounts;
create trigger set_updated_at before update on public.demo_accounts
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.demo_transactions;
create trigger set_updated_at before update on public.demo_transactions
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- New auth user -> profile row
-- ----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'role', 'customer')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- Helpers
-- ----------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.owns_account(p_account_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.demo_accounts where id = p_account_id and user_id = auth.uid()
  );
$$;

-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.demo_accounts enable row level security;
alter table public.demo_transactions enable row level security;
alter table public.audit_logs enable row level security;
alter table public.notifications enable row level security;

-- profiles
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

create policy "profiles_update_own_or_admin" on public.profiles
  for update using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- demo_accounts
create policy "accounts_select_own_or_admin" on public.demo_accounts
  for select using (user_id = auth.uid() or public.is_admin());

create policy "accounts_update_admin_only" on public.demo_accounts
  for update using (public.is_admin())
  with check (public.is_admin());

create policy "accounts_insert_admin_only" on public.demo_accounts
  for insert with check (public.is_admin());

-- demo_transactions
create policy "transactions_select_own_or_admin" on public.demo_transactions
  for select using (
    public.is_admin() or exists (
      select 1 from public.demo_accounts a
      where a.id = demo_transactions.account_id and a.user_id = auth.uid()
    )
  );

create policy "transactions_admin_write" on public.demo_transactions
  for all using (public.is_admin()) with check (public.is_admin());

-- audit_logs
create policy "audit_logs_admin_only" on public.audit_logs
  for select using (public.is_admin());

create policy "audit_logs_admin_insert" on public.audit_logs
  for insert with check (public.is_admin());

-- notifications
create policy "notifications_select_own" on public.notifications
  for select using (user_id = auth.uid() or public.is_admin());

create policy "notifications_update_own" on public.notifications
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "notifications_insert_admin" on public.notifications
  for insert with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- RPC: simulate_transaction
-- Lets a signed-in customer perform a "Send Money" / "Add Transaction"
-- action against their OWN demo account. Runs as SECURITY DEFINER so it can
-- atomically update the balance and insert the transaction + notification,
-- without granting customers direct UPDATE access to demo_accounts.
-- ----------------------------------------------------------------------------

create or replace function public.simulate_transaction(
  p_account_id uuid,
  p_type text,
  p_amount numeric,
  p_description text,
  p_counterparty text default null,
  p_category text default null
)
returns public.demo_transactions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.demo_transactions;
  v_owner uuid;
  v_withdrawal_error text;
  v_block_transfers boolean;
begin
  select user_id, withdrawal_error_message, block_transfers
    into v_owner, v_withdrawal_error, v_block_transfers
    from public.demo_accounts
    where id = p_account_id
    for update;

  if v_owner is null then
    raise exception 'Account not found';
  end if;

  if v_owner <> auth.uid() and not public.is_admin() then
    raise exception 'Not authorized for this account';
  end if;

  if p_type not in ('deposit', 'withdrawal', 'transfer', 'payment', 'refund') then
    raise exception 'Invalid transaction type';
  end if;

  if p_type = 'withdrawal' and nullif(btrim(coalesce(v_withdrawal_error, '')), '') is not null then
    raise exception '%', v_withdrawal_error;
  end if;

  if p_type = 'transfer' and coalesce(v_block_transfers, false) then
    raise exception '%', coalesce(
      nullif(btrim(coalesce(v_withdrawal_error, '')), ''),
      'Transfers are currently unavailable for this account. Please contact support.'
    );
  end if;

  update public.demo_accounts
    set balance = balance + p_amount,
        available_balance = available_balance + p_amount
    where id = p_account_id;

  insert into public.demo_transactions (account_id, type, status, amount, description, counterparty, category)
  values (p_account_id, p_type, 'completed', p_amount, p_description, p_counterparty, p_category)
  returning * into v_row;

  insert into public.notifications (user_id, title, message, type)
  values (
    v_owner,
    case when p_amount >= 0 then 'Money received' else 'Payment sent' end,
    p_description,
    'transaction'
  );

  return v_row;
end;
$$;

-- ----------------------------------------------------------------------------
-- RPC: admin_update_balance
-- Admin-only. Directly overrides a demo account balance and writes an
-- audit_logs entry capturing the previous and new balance.
-- ----------------------------------------------------------------------------

create or replace function public.admin_update_balance(
  p_account_id uuid,
  p_new_balance numeric,
  p_new_available numeric
)
returns public.demo_accounts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.demo_accounts;
  v_prev public.demo_accounts;
  v_admin_name text;
begin
  if not public.is_admin() then
    raise exception 'Admin only';
  end if;

  select * into v_prev from public.demo_accounts where id = p_account_id for update;
  if v_prev.id is null then
    raise exception 'Account not found';
  end if;

  select full_name into v_admin_name from public.profiles where id = auth.uid();

  update public.demo_accounts
    set balance = p_new_balance,
        available_balance = p_new_available
    where id = p_account_id
    returning * into v_row;

  insert into public.audit_logs (admin_id, admin_name, action, target_table, target_id, target_label, previous_value, new_value)
  values (
    auth.uid(),
    v_admin_name,
    'balance_update',
    'demo_accounts',
    p_account_id,
    v_row.account_name,
    jsonb_build_object('balance', v_prev.balance, 'available_balance', v_prev.available_balance),
    jsonb_build_object('balance', v_row.balance, 'available_balance', v_row.available_balance)
  );

  insert into public.notifications (user_id, title, message, type)
  values (
    v_row.user_id,
    'Balance updated by bank staff',
    'Your simulated balance was adjusted by an administrator.',
    'warning'
  );

  return v_row;
end;
$$;

-- ----------------------------------------------------------------------------
-- Realtime
-- ----------------------------------------------------------------------------

alter publication supabase_realtime add table public.demo_accounts;
alter publication supabase_realtime add table public.demo_transactions;
alter publication supabase_realtime add table public.notifications;
