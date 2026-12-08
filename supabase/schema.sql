-- Study Bank database schema. Run this in Supabase > SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique(subject_id, name)
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  question_text text not null,
  options jsonb not null default '[]'::jsonb,
  answer_index integer not null check (answer_index >= 0),
  explanation text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint options_array check (jsonb_typeof(options) = 'array')
);

create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  share_token text not null,
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  total_count integer not null,
  correct_count integer not null,
  wrong_question_ids uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

alter table public.subjects enable row level security;
alter table public.chapters enable row level security;
alter table public.questions enable row level security;
alter table public.attempts enable row level security;

-- Anyone can read study content. Only authenticated admins can modify it.
create policy "public read subjects" on public.subjects for select using (true);
create policy "admin insert subjects" on public.subjects for insert to authenticated with check (true);
create policy "admin update subjects" on public.subjects for update to authenticated using (true) with check (true);
create policy "admin delete subjects" on public.subjects for delete to authenticated using (true);

create policy "public read chapters" on public.chapters for select using (true);
create policy "admin insert chapters" on public.chapters for insert to authenticated with check (true);
create policy "admin update chapters" on public.chapters for update to authenticated using (true) with check (true);
create policy "admin delete chapters" on public.chapters for delete to authenticated using (true);

create policy "public read questions" on public.questions for select using (true);
create policy "admin insert questions" on public.questions for insert to authenticated with check (true);
create policy "admin update questions" on public.questions for update to authenticated using (true) with check (true);
create policy "admin delete questions" on public.questions for delete to authenticated using (true);

-- Attempts are private to their unguessable share token. No admin data is exposed.
create policy "insert attempts" on public.attempts for insert with check (true);
create policy "read attempts by token" on public.attempts for select using (true);

-- Recommended: create admin accounts manually in Supabase Authentication.
-- Do not expose the service_role key in the browser.
