-- NFX Persona — database schema
-- Run this in the Supabase SQL editor (or via the CLI).

create table if not exists public.generations (
  id uuid primary key,
  theme_id text not null,
  gender text not null,
  selfie_path text,
  result_path text,
  status text not null default 'completed',
  ip_hash text not null,
  error text,
  created_at timestamptz not null default now()
);

-- Speeds up the rolling-window rate-limit count.
create index if not exists generations_ip_hash_created_at_idx
  on public.generations (ip_hash, created_at desc);

-- The service role bypasses RLS, so no policies are required for the API route.
-- Keep RLS enabled so the anon/public key can never read rows.
alter table public.generations enable row level security;

-- Storage buckets (create these in Dashboard → Storage, or uncomment below):
-- insert into storage.buckets (id, name, public) values ('selfies', 'selfies', true) on conflict do nothing;
-- insert into storage.buckets (id, name, public) values ('results', 'results', true) on conflict do nothing;
