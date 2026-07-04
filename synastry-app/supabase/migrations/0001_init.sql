-- Synastry: core schema, RLS, and the daily-push scheduling job.

create extension if not exists pgcrypto;

-- ============================================================================
-- profiles: one row per authenticated user, holds their own birth data + chart
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  birth_date date not null,
  birth_time time, -- null means "unknown time"
  birth_time_known boolean not null default true,
  birth_city text not null,
  birth_lat double precision not null,
  birth_lng double precision not null,
  birth_tz text not null,
  chart jsonb,
  chart_computed_at timestamptz,
  expo_push_token text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

-- ============================================================================
-- people: saved partners/friends/crushes belonging to a user
-- ============================================================================
create table if not exists public.people (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  relationship_label text, -- "partner" | "crush" | "friend" | "family" | custom
  birth_date date not null,
  birth_time time,
  birth_time_known boolean not null default true,
  birth_city text not null,
  birth_lat double precision not null,
  birth_lng double precision not null,
  birth_tz text not null,
  chart jsonb,
  chart_computed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.people enable row level security;

create policy "people_select_own" on public.people
  for select using (auth.uid() = user_id);
create policy "people_insert_own" on public.people
  for insert with check (auth.uid() = user_id);
create policy "people_update_own" on public.people
  for update using (auth.uid() = user_id);
create policy "people_delete_own" on public.people
  for delete using (auth.uid() = user_id);

-- ============================================================================
-- synastry_reports: cached compatibility results; row count = usage counter
-- ============================================================================
create table if not exists public.synastry_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  person_id uuid not null references public.people (id) on delete cascade,
  score int not null,
  aspects jsonb not null,
  reading jsonb not null,
  created_at timestamptz not null default now(),
  unique (user_id, person_id)
);

alter table public.synastry_reports enable row level security;

create policy "synastry_reports_select_own" on public.synastry_reports
  for select using (auth.uid() = user_id);
create policy "synastry_reports_insert_own" on public.synastry_reports
  for insert with check (auth.uid() = user_id);

-- ============================================================================
-- daily_readings: one cached reading per user per calendar day (UTC date)
-- ============================================================================
create table if not exists public.daily_readings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  reading_date date not null,
  tier text not null check (tier in ('basic', 'full')),
  content jsonb not null,
  created_at timestamptz not null default now(),
  unique (user_id, reading_date)
);

alter table public.daily_readings enable row level security;

create policy "daily_readings_select_own" on public.daily_readings
  for select using (auth.uid() = user_id);
create policy "daily_readings_insert_own" on public.daily_readings
  for insert with check (auth.uid() = user_id);

-- ============================================================================
-- subscribers: server-side source of truth for entitlement, kept in sync by
-- the revenuecat-webhook Edge Function. The app NEVER sets is_pro directly.
-- ============================================================================
create table if not exists public.subscribers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  revenuecat_app_user_id text unique,
  is_pro boolean not null default false,
  product_id text,
  expires_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.subscribers enable row level security;

-- Users may read their own entitlement row, but only the webhook (service role,
-- which bypasses RLS) may write to it.
create policy "subscribers_select_own" on public.subscribers
  for select using (auth.uid() = user_id);

create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger subscribers_set_updated_at
  before update on public.subscribers
  for each row execute function public.set_updated_at();
