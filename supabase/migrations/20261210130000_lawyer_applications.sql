-- Lawyer signup applications.
--
-- The public "Apply to join the guidance panel" form has no login, so the anon
-- role can insert and read. The internal admin dashboard (also browser-only in
-- this preview) updates the review status with the same publishable key.
-- Nothing sensitive beyond professional contact details is collected.

create table public.lawyer_applications (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(trim(full_name)) > 1),
  email text not null,
  phone text not null default '',
  bar_council_id text not null,
  city text not null,
  practice_area text not null,
  experience_years integer not null default 0
    check (experience_years between 0 and 70),
  languages text not null default '',
  courts text not null default '',
  fee_amount integer not null default 0 check (fee_amount >= 0),
  bio text not null default '',
  status text not null default 'NEW'
    check (status in ('NEW', 'REVIEWING', 'APPROVED', 'REJECTED')),
  note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create index lawyer_applications_status_created_idx
on public.lawyer_applications (status, created_at desc);

create index lawyer_applications_created_idx
on public.lawyer_applications (created_at desc);

alter table public.lawyer_applications enable row level security;

create policy "applications: public apply"
on public.lawyer_applications for insert
to anon, authenticated
with check (status = 'NEW');

create policy "applications: read"
on public.lawyer_applications for select
to anon, authenticated
using (true);

create policy "applications: review"
on public.lawyer_applications for update
to anon, authenticated
using (true)
with check (status in ('NEW', 'REVIEWING', 'APPROVED', 'REJECTED'));

grant select, insert, update on public.lawyer_applications to anon, authenticated;
