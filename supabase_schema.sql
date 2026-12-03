-- Run this once in Supabase -> SQL Editor to enable 24/7 persistent storage
-- for GAMERU accounts, balances, daily wheel, bonuses, and Telegram Admin Bot.

create table if not exists public.gameru_kv (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.gameru_kv enable row level security;

-- Service Role Key (used on Vercel server API routes) bypasses RLS automatically.
-- Optional policy if using anon key in development:
create policy if not exists "Allow service access to gameru_kv"
  on public.gameru_kv
  for all
  using (true)
  with check (true);
