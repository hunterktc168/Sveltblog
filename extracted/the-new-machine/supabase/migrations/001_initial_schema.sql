create extension if not exists "pgcrypto";

create table public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.manifesto_parts (
  id uuid primary key default gen_random_uuid(),
  part_number smallint not null unique check (part_number between 1 and 4),
  title text not null,
  content_markdown text not null,
  publish_date timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index idx_manifesto_parts_part_number on public.manifesto_parts(part_number);
create index idx_manifesto_parts_publish_date on public.manifesto_parts(publish_date);

create table public.stress_test_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  prompt_text text not null,
  model_responses_json jsonb not null,
  created_at timestamptz not null default now()
);

create index idx_stress_test_runs_user_id on public.stress_test_runs(user_id);
create index idx_stress_test_runs_created_at on public.stress_test_runs(created_at desc);

alter table public.subscribers enable row level security;
alter table public.manifesto_parts enable row level security;
alter table public.stress_test_runs enable row level security;

create policy "Public read published manifesto parts"
  on public.manifesto_parts for select
  using (publish_date <= now());

create policy "Anyone can subscribe"
  on public.subscribers for insert
  with check (true);

create policy "Users read own stress test runs"
  on public.stress_test_runs for select
  using (auth.uid() = user_id);

create policy "Anyone can insert stress test run"
  on public.stress_test_runs for insert
  with check (true);
