-- Table privileges for the API roles.
-- RLS decides which rows each user sees; these grants allow the roles to reach
-- the tables at all.

grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.cases to authenticated;
grant select, insert, update, delete on public.case_messages to authenticated;
grant select, insert, delete on public.case_documents to authenticated;
grant select on public.advocates to anon, authenticated;
grant select, insert, update on public.lawyer_requests to authenticated;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.owns_case(uuid) to authenticated;
