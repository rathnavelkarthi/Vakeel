-- Vakeelapp database schema
-- Mirrors the shapes used in src/lib/auth.tsx and src/data/mockData.ts.
-- Every table has Row Level Security. Users see only their own rows.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Helpers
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
-- profiles: one row per auth user
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  name text not null default 'User',
  city text not null default 'Mumbai, Maharashtra',
  language text not null default 'English' check (language in ('English', 'Tamil')),
  plan text not null default 'Free plan',
  purpose text,
  topic text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Create the profile when a user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name)
  values (
    new.id,
    new.email,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'name', ''),
      initcap(split_part(new.email, '@', 1))
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Security definer: reads profiles without tripping its own RLS.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

alter table public.profiles enable row level security;

create policy "profiles: read own"
on public.profiles for select
using (id = auth.uid() or public.is_admin());

create policy "profiles: update own"
on public.profiles for update
using (id = auth.uid())
with check (id = auth.uid() and role = 'user');

-- ---------------------------------------------------------------------------
-- cases
-- ---------------------------------------------------------------------------

create table public.cases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null default 'New legal chat',
  city text not null default 'India',
  status text not null default 'OPEN' check (status in ('OPEN', 'DRAFT')),
  matter text not null default 'General legal enquiry',
  location_label text not null default '',
  amount_label text not null default '',
  strength_score integer not null default 40 check (strength_score between 0 and 100),
  strength_label text not null default 'EARLY'
    check (strength_label in ('STRONG', 'MODERATE', 'EARLY')),
  limitation text not null default '3 years',
  next_step text not null default '',
  forum text not null default '',
  overdue text,
  what_they_see text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index cases_user_updated_idx on public.cases (user_id, updated_at desc);

create or replace function public.owns_case(p_case_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.cases
    where id = p_case_id and user_id = auth.uid()
  );
$$;

create trigger cases_set_updated_at
before update on public.cases
for each row execute function public.set_updated_at();

alter table public.cases enable row level security;

create policy "cases: read own"
on public.cases for select
using (user_id = auth.uid() or public.is_admin());

create policy "cases: insert own"
on public.cases for insert
with check (user_id = auth.uid());

create policy "cases: update own"
on public.cases for update
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "cases: delete own"
on public.cases for delete
using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- case_messages
-- ---------------------------------------------------------------------------

create table public.case_messages (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null default '',
  timestamp_label text not null default '',
  citations text[] not null default '{}',
  model_used text,
  is_initial_analysis boolean not null default false,
  kind text not null default 'chat' check (kind in ('chat', 'lawyer-request')),
  request_id uuid,
  reaction text check (reaction in ('up', 'down')),
  created_at timestamptz not null default now()
);

create index case_messages_case_created_idx on public.case_messages (case_id, created_at);

alter table public.case_messages enable row level security;

create policy "messages: read own"
on public.case_messages for select
using (public.owns_case(case_id) or public.is_admin());

create policy "messages: insert own"
on public.case_messages for insert
with check (public.owns_case(case_id));

create policy "messages: update own"
on public.case_messages for update
using (public.owns_case(case_id))
with check (public.owns_case(case_id));

create policy "messages: delete own"
on public.case_messages for delete
using (public.owns_case(case_id));

-- ---------------------------------------------------------------------------
-- case_documents
-- ---------------------------------------------------------------------------

create table public.case_documents (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases (id) on delete cascade,
  name text not null,
  meta text not null default '',
  content_preview text,
  created_at timestamptz not null default now()
);

create index case_documents_case_idx on public.case_documents (case_id);

alter table public.case_documents enable row level security;

create policy "documents: read own"
on public.case_documents for select
using (public.owns_case(case_id) or public.is_admin());

create policy "documents: insert own"
on public.case_documents for insert
with check (public.owns_case(case_id));

create policy "documents: delete own"
on public.case_documents for delete
using (public.owns_case(case_id));

-- ---------------------------------------------------------------------------
-- advocates: shared catalogue. Read-only for clients, written by the service role.
-- ---------------------------------------------------------------------------

create table public.advocates (
  id uuid primary key default gen_random_uuid(),
  initials text not null,
  name text not null,
  subtitle text not null default '',
  practice_area text not null,
  city text not null,
  courts text[] not null default '{}',
  languages text not null default '',
  experience_years integer not null default 0 check (experience_years >= 0),
  consultation_format text not null default '',
  fee text not null default '',
  fee_amount integer not null default 0,
  next_available text not null default '',
  available_this_week boolean not null default false,
  bio text not null default '',
  bar_council_id text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index advocates_practice_city_idx on public.advocates (practice_area, city);

alter table public.advocates enable row level security;

create policy "advocates: read active"
on public.advocates for select
to anon, authenticated
using (active = true);

-- ---------------------------------------------------------------------------
-- lawyer_requests
-- ---------------------------------------------------------------------------

create table public.lawyer_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  case_id uuid references public.cases (id) on delete set null,
  case_title text not null default 'New legal chat',
  matter text not null default 'General legal enquiry',
  city text not null default '',
  user_email text not null,
  user_name text not null,
  message text not null default '',
  status text not null default 'NEW' check (status in ('NEW', 'REVIEWING', 'ROUTED')),
  assigned_advocate_ids uuid[] not null default '{}',
  note text,
  created_at timestamptz not null default now(),
  routed_at timestamptz
);

create index lawyer_requests_status_created_idx
on public.lawyer_requests (status, created_at desc);

alter table public.lawyer_requests enable row level security;

create policy "requests: read own"
on public.lawyer_requests for select
using (user_id = auth.uid() or public.is_admin());

create policy "requests: insert own"
on public.lawyer_requests for insert
with check (user_id = auth.uid());

-- Users may only cancel/withdraw. Status changes belong to admins.
create policy "requests: admin update"
on public.lawyer_requests for update
using (public.is_admin())
with check (public.is_admin());

-- One open request per case.
create unique index lawyer_requests_one_open_per_case
on public.lawyer_requests (case_id)
where status in ('NEW', 'REVIEWING');
