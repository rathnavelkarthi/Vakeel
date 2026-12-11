-- Harden Row Level Security on public.lawyer_applications.
--
-- ---------------------------------------------------------------------------
-- What was open
-- ---------------------------------------------------------------------------
-- 20261210130000_lawyer_applications.sql shipped three policies plus a blanket
-- grant:
--
--   "applications: public apply"  insert, anon + authenticated, status = 'NEW'
--   "applications: read"          select, anon + authenticated, using (true)
--   "applications: review"        update, anon + authenticated, using (true)
--   grant select, insert, update on public.lawyer_applications
--     to anon, authenticated;
--
-- "applications: read" and "applications: review" matched every row for every
-- caller. The publishable anon key is embedded in the browser bundle, so any
-- visitor could GET /rest/v1/lawyer_applications and receive every applicant:
-- full name, email, phone, Bar Council enrolment number, city, practice area,
-- years of experience, languages, courts, fee and bio. The same visitor could
-- PATCH any row to any status (NEW / REVIEWING / APPROVED / REJECTED) and write
-- any note, with no login and no audit trail. That is an unauthenticated read
-- and write of personal data.
--
-- ---------------------------------------------------------------------------
-- What is now closed
-- ---------------------------------------------------------------------------
--   * "applications: read"   dropped. Replaced by "applications: admin read",
--     which is authenticated-only and gated on public.is_admin().
--   * "applications: review" dropped. Replaced by "applications: admin review",
--     which is authenticated-only, gated on public.is_admin() on both the
--     using and the with check side, and still constrains the status enum.
--   * "applications: public apply" is deliberately NOT touched: the public
--     signup form has no login and must keep inserting status = 'NEW' rows.
--   * anon loses UPDATE entirely. anon SELECT survives only as a capability
--     check on the new application_token column (see below); with no matching
--     request header it matches zero rows.
--
-- ---------------------------------------------------------------------------
-- Behavioural impact
-- ---------------------------------------------------------------------------
-- Admin dashboard (/app/admin):
--   The dashboard is browser-only in this preview. It authenticates against a
--   hard-coded credential in src/lib/auth.tsx, not Supabase Auth, and it reads
--   and writes this table with the publishable anon key through
--   src/lib/supabaseRest.ts. There is therefore no auth.uid() on those
--   requests, public.is_admin() returns false, and:
--     - fetchCloudApplications() now returns [] (zero rows visible to anon), so
--       the panel shows only this browser's local copy (localStorage key
--       vakeel_lawyer_applications_v1) instead of every applicant's row.
--     - pushStatus() now receives HTTP 403 from PostgREST; the review buttons
--       still update local state but no longer reach the database.
--   This is the intended outcome of this migration, not a regression to work
--   around. Real admin access requires signing in through Supabase Auth with a
--   public.profiles row whose role = 'admin', and sending that session's access
--   token instead of the anon key.
--
-- Public signup form:
--   Inserting still works. anon keeps INSERT and the untouched
--   "applications: public apply" policy. The submission is persisted exactly as
--   before. One visible difference: cloudInsert() sends
--   Prefer: return=representation, and with no x-application-token header on
--   the request the new anon SELECT policy matches nothing, so PostgREST
--   returns an empty representation. pushApplication() then returns null, the
--   app keeps the local draft id (app-<timestamp>) and reports the cloud as
--   offline, even though the row was written. No data is lost.
--
-- Data incident:
--   Every row already in public.lawyer_applications was readable and writable
--   by anyone holding the publishable key for as long as the open policies were
--   live. The operator should treat the existing table as a data incident:
--   review the rows for anything unexpected (statuses or notes nobody set,
--   rows nobody submitted), and decide whether to notify the applicants whose
--   personal and professional contact details were exposed.
--
-- ---------------------------------------------------------------------------
-- Applicant read-own path (schema change and the client change it needs)
-- ---------------------------------------------------------------------------
-- A submitter has no session, so there is no auth.uid() to match on, and the
-- table had no column that could act as a capability. RLS cannot express "the
-- row I just inserted" for an anonymous caller, and a created_at time window is
-- not a security boundary. The recommended "no anon SELECT at all" variant is
-- not reachable here either: PostgreSQL requires SELECT privilege for
-- INSERT ... RETURNING, and the existing client always asks for a
-- representation, so revoking anon's SELECT outright would turn every public
-- signup into an HTTP 403 and silently drop the submission.
--
-- The minimum schema change is therefore a capability token:
--   application_token uuid not null default gen_random_uuid()
-- with a unique index. The anon SELECT policy below matches a row only when the
-- caller sends the matching token in the x-application-token request header
-- (read through PostgREST's request.headers GUC). The token is not a login and
-- is not a substitute for Supabase Auth; it is a per-row secret.
--
-- Client change required to use it (none of it is in this migration, the app
-- files are out of scope here):
--   1. Generate a v4 UUID in the browser and send it as `application_token` in
--      the POST body, so the caller knows the token before the row exists.
--   2. Send the header `x-application-token: <uuid>` on that insert and on any
--      later GET of the row. Without the header the SELECT policy matches
--      nothing, which is the whole point.
--   3. Persist the token in localStorage next to the draft if the applicant
--      should be able to re-read their own submission later; it cannot be
--      recovered otherwise.
--   4. Confirm the project's CORS configuration echoes x-application-token in
--      Access-Control-Allow-Headers, otherwise the browser preflight drops it.
-- An authenticated admin is unaffected: the admin policy is OR-ed with this one
-- and still sees every row.

-- ---------------------------------------------------------------------------
-- Capability token for the applicant read-own path
-- ---------------------------------------------------------------------------

alter table public.lawyer_applications
  add column if not exists application_token uuid not null default gen_random_uuid();

-- Unique, so a token can never point at two rows: a caller who replays a token
-- reads exactly one row, and a submitter cannot collide with another row.
create unique index if not exists lawyer_applications_token_idx
on public.lawyer_applications (application_token);

-- ---------------------------------------------------------------------------
-- Replace the open policies
-- ---------------------------------------------------------------------------

drop policy if exists "applications: read" on public.lawyer_applications;
drop policy if exists "applications: review" on public.lawyer_applications;

-- Admins read everything. Anonymous and non-admin callers fall through to the
-- applicant policy below, which matches zero rows without a valid token.
drop policy if exists "applications: admin read" on public.lawyer_applications;
create policy "applications: admin read"
on public.lawyer_applications for select
to authenticated
using (public.is_admin());

-- Admins review. The with check keeps the status enum enforced at the policy
-- layer as well as at the table check constraint.
drop policy if exists "applications: admin review" on public.lawyer_applications;
create policy "applications: admin review"
on public.lawyer_applications for update
to authenticated
using (public.is_admin())
with check (
  public.is_admin()
  and status in ('NEW', 'REVIEWING', 'APPROVED', 'REJECTED')
);

-- A submitter reads back only the row whose token they present. Comparing as
-- text keeps a malformed header value from raising a cast error inside the
-- policy, which would otherwise abort the insert that is being evaluated.
drop policy if exists "applications: applicant read own" on public.lawyer_applications;
create policy "applications: applicant read own"
on public.lawyer_applications for select
to anon, authenticated
using (
  application_token::text = coalesce(
    nullif(current_setting('request.headers', true), '')::json ->> 'x-application-token',
    ''
  )
);

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------

revoke select, update on public.lawyer_applications from anon;

grant insert on public.lawyer_applications to anon;

-- Narrow re-grant, deliberately: the applicant policy above is an anon SELECT
-- policy, so it needs the privilege to exist, and PostgreSQL rejects
-- INSERT ... RETURNING without SELECT privilege, which would break the public
-- signup form (see the header). The privilege alone grants nothing: RLS is
-- enabled and the only anon SELECT policy matches a row solely on a presented
-- token, so an unheadered `select=*` returns zero rows.
grant select on public.lawyer_applications to anon;

grant select, insert, update on public.lawyer_applications to authenticated;
