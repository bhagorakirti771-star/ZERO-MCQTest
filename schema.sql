-- ZERO MCQ TEST — Phase 1 database schema
-- Run in Supabase SQL Editor.

create extension if not exists pgcrypto;

do $$ begin
  create type public.app_role as enum ('student', 'admin');
exception when duplicate_object then null;
end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  phone text,
  display_name text,
  preferred_language text not null default 'hi' check (preferred_language in ('hi','en')),
  role public.app_role not null default 'student',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name_en text not null,
  name_hi text not null,
  slug text not null unique,
  description text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  name_en text not null,
  name_hi text not null,
  slug text not null,
  description text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(subject_id, slug)
);

create index if not exists topics_subject_id_idx on public.topics(subject_id);
create index if not exists subjects_active_sort_idx on public.subjects(is_active, sort_order);

-- Phase 1 foundation for the question bank (actual authoring/import UI is Phase 2).
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete restrict,
  topic_id uuid references public.topics(id) on delete set null,
  question_hi text not null,
  question_en text,
  option_a_hi text not null,
  option_b_hi text not null,
  option_c_hi text not null,
  option_d_hi text not null,
  option_a_en text,
  option_b_en text,
  option_c_en text,
  option_d_en text,
  correct_answer char(1) not null check (correct_answer in ('A','B','C','D')),
  explanation_hi text,
  explanation_en text,
  difficulty text not null default 'medium' check (difficulty in ('easy','medium','hard')),
  is_active boolean not null default true,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists questions_subject_topic_idx on public.questions(subject_id, topic_id);

-- Create a profile automatically for each new Supabase Auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, phone)
  values (new.id, new.phone)
  on conflict (id) do update set phone = excluded.phone;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
for each row execute procedure public.set_updated_at();

drop trigger if exists subjects_updated_at on public.subjects;
create trigger subjects_updated_at before update on public.subjects
for each row execute procedure public.set_updated_at();

drop trigger if exists topics_updated_at on public.topics;
create trigger topics_updated_at before update on public.topics
for each row execute procedure public.set_updated_at();

drop trigger if exists questions_updated_at on public.questions;
create trigger questions_updated_at before update on public.questions
for each row execute procedure public.set_updated_at();

-- Helper: current user's role. Security definer avoids recursive RLS on profiles.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.topics enable row level security;
alter table public.questions enable row level security;

-- Profiles: users can read/update their own non-role fields. Admin can read all.
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
for select to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

-- Publicly readable active subjects/topics; only admin can mutate.
drop policy if exists "subjects_read_active_or_admin" on public.subjects;
create policy "subjects_read_active_or_admin" on public.subjects
for select
using (is_active = true or public.is_admin());

drop policy if exists "subjects_admin_insert" on public.subjects;
create policy "subjects_admin_insert" on public.subjects
for insert to authenticated with check (public.is_admin());

drop policy if exists "subjects_admin_update" on public.subjects;
create policy "subjects_admin_update" on public.subjects
for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "subjects_admin_delete" on public.subjects;
create policy "subjects_admin_delete" on public.subjects
for delete to authenticated using (public.is_admin());

drop policy if exists "topics_read_active_or_admin" on public.topics;
create policy "topics_read_active_or_admin" on public.topics
for select
using (is_active = true or public.is_admin());

drop policy if exists "topics_admin_insert" on public.topics;
create policy "topics_admin_insert" on public.topics
for insert to authenticated with check (public.is_admin());

drop policy if exists "topics_admin_update" on public.topics;
create policy "topics_admin_update" on public.topics
for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "topics_admin_delete" on public.topics;
create policy "topics_admin_delete" on public.topics
for delete to authenticated using (public.is_admin());

-- Question content is admin-only until the test engine is implemented with safe answer hiding.
drop policy if exists "questions_admin_all" on public.questions;
create policy "questions_admin_all" on public.questions
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

grant usage on schema public to anon, authenticated;
grant select on public.subjects, public.topics to anon, authenticated;
grant select on public.profiles to authenticated;
-- Users may edit only these profile fields; role and phone remain protected.
revoke update on public.profiles from authenticated;
grant update (display_name, preferred_language) on public.profiles to authenticated;
grant insert, update, delete on public.subjects, public.topics to authenticated;
grant select, insert, update, delete on public.questions to authenticated;

-- Seed the initial subject list. Reasoning is included once.
insert into public.subjects (name_en, name_hi, slug, sort_order)
values
 ('Rajasthan GK', 'राजस्थान सामान्य ज्ञान', 'rajasthan-gk', 1),
 ('General Knowledge', 'सामान्य ज्ञान', 'general-knowledge', 2),
 ('Current Affairs', 'समसामयिकी', 'current-affairs', 3),
 ('Geography', 'भूगोल', 'geography', 4),
 ('Science', 'विज्ञान', 'science', 5),
 ('History', 'इतिहास', 'history', 6),
 ('Maths', 'गणित', 'maths', 7),
 ('Reasoning', 'रीजनिंग', 'reasoning', 8),
 ('English Grammar', 'अंग्रेजी व्याकरण', 'english-grammar', 9),
 ('Computer', 'कंप्यूटर', 'computer', 10),
 ('Other Competitive Exams', 'अन्य प्रतियोगी परीक्षाएँ', 'other-competitive-exams', 11)
on conflict (slug) do nothing;
