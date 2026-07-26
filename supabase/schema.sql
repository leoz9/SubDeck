create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  default_currency text not null default 'CNY',
  reminder_email text,
  email_reminder_enabled boolean not null default true,
  reminder_time text not null default '09:00',
  locale text not null default 'en' check (locale in ('en', 'zh-CN')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
add column if not exists locale text not null default 'en';

-- Existing databases only get the column above, so attach the same check the
-- create-table path declares.
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_locale_check'
  ) then
    alter table public.profiles
    add constraint profiles_locale_check check (locale in ('en', 'zh-CN'));
  end if;
end
$$;

create table if not exists public.ai_provider_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  base_url text not null,
  token_ciphertext text not null,
  token_iv text not null,
  token_auth_tag text not null,
  token_suffix text not null,
  parse_model text not null,
  transcription_model text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ai_subscription_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  draft jsonb not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '15 minutes')
);

create index if not exists ai_subscription_drafts_expiry_idx
on public.ai_subscription_drafts (user_id, expires_at);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  category text not null default 'Other',
  amount numeric(12, 2) not null,
  currency text not null default 'CNY',
  billing_cycle text not null check (
    billing_cycle in ('free', 'weekly', 'monthly', 'quarterly', 'yearly')
  ),
  billing_model text not null default 'standard' check (
    billing_model in ('free', 'standard', 'bundle')
  ),
  subscription_channel text,
  tags text[] not null default array[]::text[],
  expires_at date,
  price_lines jsonb not null default '[]'::jsonb,
  next_billing_date date not null,
  payment_method text,
  website_url text,
  cancel_url text,
  reminder_days int[] not null default array[1, 3, 7],
  email_reminder_enabled boolean not null default true,
  status text not null default 'active' check (
    status in ('active', 'paused', 'cancelled')
  ),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.subscriptions
add column if not exists billing_model text not null default 'standard';

alter table public.subscriptions
add column if not exists subscription_channel text;

alter table public.subscriptions
add column if not exists tags text[] not null default array[]::text[];

alter table public.subscriptions
add column if not exists expires_at date;

alter table public.subscriptions
add column if not exists price_lines jsonb not null default '[]'::jsonb;

alter table public.subscriptions
drop constraint if exists subscriptions_billing_cycle_check;

alter table public.subscriptions
add constraint subscriptions_billing_cycle_check check (
  billing_cycle in ('free', 'weekly', 'monthly', 'quarterly', 'yearly')
);

alter table public.subscriptions
drop constraint if exists subscriptions_billing_model_check;

alter table public.subscriptions
add constraint subscriptions_billing_model_check check (
  billing_model in ('free', 'standard', 'bundle')
);

create table if not exists public.reminder_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subscription_id uuid not null references public.subscriptions(id) on delete cascade,
  reminder_date date not null,
  days_before int not null,
  channel text not null default 'email',
  status text not null default 'sent' check (
    status in ('sent', 'skipped', 'failed')
  ),
  error_message text,
  created_at timestamptz not null default now(),
  unique(subscription_id, reminder_date, days_before, channel)
);

create index if not exists subscriptions_user_next_billing_idx
on public.subscriptions (user_id, next_billing_date);

create index if not exists subscriptions_user_status_idx
on public.subscriptions (user_id, status);

create index if not exists reminder_logs_subscription_date_idx
on public.reminder_logs (subscription_id, reminder_date);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists subscriptions_set_updated_at on public.subscriptions;
create trigger subscriptions_set_updated_at
before update on public.subscriptions
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, reminder_email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.subscriptions enable row level security;
alter table public.reminder_logs enable row level security;
alter table public.ai_provider_settings enable row level security;
alter table public.ai_subscription_drafts enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
on public.profiles for select
using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
on public.profiles for insert
with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
on public.profiles for update
using (auth.uid() = id)
with check (auth.uid() = id);

drop policy if exists "Users can view own subscriptions" on public.subscriptions;
create policy "Users can view own subscriptions"
on public.subscriptions for select
using (auth.uid() = user_id);

drop policy if exists "Users can insert own subscriptions" on public.subscriptions;
create policy "Users can insert own subscriptions"
on public.subscriptions for insert
with check (auth.uid() = user_id);

drop policy if exists "Users can update own subscriptions" on public.subscriptions;
create policy "Users can update own subscriptions"
on public.subscriptions for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users can delete own subscriptions" on public.subscriptions;
create policy "Users can delete own subscriptions"
on public.subscriptions for delete
using (auth.uid() = user_id);

drop policy if exists "Users can view own reminder logs" on public.reminder_logs;
create policy "Users can view own reminder logs"
on public.reminder_logs for select
using (auth.uid() = user_id);

-- No browser-facing policies are created for ai_provider_settings.
-- It is intentionally accessible only through the service-role server client.

drop policy if exists "Users can view own AI drafts" on public.ai_subscription_drafts;
create policy "Users can view own AI drafts"
on public.ai_subscription_drafts for select
using (auth.uid() = user_id and expires_at > now());

drop policy if exists "Users can insert own AI drafts" on public.ai_subscription_drafts;
create policy "Users can insert own AI drafts"
on public.ai_subscription_drafts for insert
with check (auth.uid() = user_id);

drop policy if exists "Users can delete own AI drafts" on public.ai_subscription_drafts;
create policy "Users can delete own AI drafts"
on public.ai_subscription_drafts for delete
using (auth.uid() = user_id);
