-- Remove the application row used to verify the signup -> admin -> Supabase flow.
delete from public.lawyer_applications
where email = 'meera.k@chambers.in'
  and full_name = 'Adv. Meera Krishnan';
