-- ============================================================================
-- RupeeTrack V1 - Complete PostgreSQL Schema for Supabase (Free Tier Ready)
-- Run this entire script once in Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. CATEGORIES TABLE
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 50),
  type text not null check (type in ('expense', 'income')),
  icon text not null default 'Wallet',
  color text not null default '#10b981',
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_categories_user on public.categories(user_id, is_archived);

-- 2. RECURRING RULES TABLE
create table if not exists public.recurring_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete restrict,
  title text not null check (char_length(trim(title)) between 1 and 80),
  amount numeric(12, 2) not null check (amount > 0),
  type text not null check (type in ('expense', 'income')),
  frequency text not null check (frequency in ('daily', 'weekly', 'monthly', 'yearly')),
  next_run_date date not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_recurring_due on public.recurring_rules(user_id, is_active, next_run_date);

-- 3. TRANSACTIONS TABLE
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete restrict,
  amount numeric(12, 2) not null check (amount > 0),
  type text not null check (type in ('expense', 'income')),
  transaction_date date not null default current_date,
  note text,
  recurring_rule_id uuid references public.recurring_rules(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_transactions_user_date on public.transactions(user_id, transaction_date desc);

-- Strict idempotency guard: prevents duplicate auto-generated transactions for the same recurring rule & date
create unique index if not exists uq_recurring_occurrence
  on public.transactions(recurring_rule_id, transaction_date)
  where recurring_rule_id is not null;

-- 4. MONTHLY BUDGETS TABLE
-- Note: category_id = NULL represents the Overall Monthly Budget cap.
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete cascade,
  month_year text not null check (month_year ~ '^[0-9]{4}-[0-9]{2}$'),
  limit_amount numeric(12, 2) not null check (limit_amount > 0),
  created_at timestamptz not null default now()
);

-- Separate unique indexes for NULL overall budget vs specific category budget per month
create unique index if not exists uq_budgets_overall_month
  on public.budgets(user_id, month_year)
  where category_id is null;

create unique index if not exists uq_budgets_category_month
  on public.budgets(user_id, category_id, month_year)
  where category_id is not null;

-- ============================================================================
-- 5. ROW-LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
alter table public.categories enable row level security;
alter table public.recurring_rules enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;

-- Categories Policies
drop policy if exists "Users manage own categories" on public.categories;
create policy "Users manage own categories"
  on public.categories
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Recurring Rules Policies
drop policy if exists "Users manage own recurring rules" on public.recurring_rules;
create policy "Users manage own recurring rules"
  on public.recurring_rules
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Transactions Policies
drop policy if exists "Users manage own transactions" on public.transactions;
create policy "Users manage own transactions"
  on public.transactions
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Budgets Policies
drop policy if exists "Users manage own budgets" on public.budgets;
create policy "Users manage own budgets"
  on public.budgets
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- 6. AUTO-SEED DEFAULT CATEGORIES ON NEW USER SIGNUP
-- ============================================================================
create or replace function public.handle_new_user_categories()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.categories (user_id, name, type, icon, color)
  values
    (new.id, 'Food & Dining', 'expense', 'Utensils', '#f97316'),
    (new.id, 'Groceries', 'expense', 'ShoppingBag', '#10b981'),
    (new.id, 'Transport', 'expense', 'Car', '#3b82f6'),
    (new.id, 'Bills & Utilities', 'expense', 'Zap', '#eab308'),
    (new.id, 'Rent & Housing', 'expense', 'Home', '#8b5cf6'),
    (new.id, 'Shopping', 'expense', 'Gift', '#ec4899'),
    (new.id, 'Health', 'expense', 'HeartPulse', '#ef4444'),
    (new.id, 'Entertainment', 'expense', 'Film', '#06b6d4'),
    (new.id, 'Salary', 'income', 'Briefcase', '#10b981'),
    (new.id, 'Freelance & Other', 'income', 'TrendingUp', '#14b8a6');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_seed_categories on auth.users;
create trigger on_auth_user_created_seed_categories
  after insert on auth.users
  for each row execute procedure public.handle_new_user_categories();
