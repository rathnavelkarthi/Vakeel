-- Remove the row used to verify that the public signup form can insert.
delete from public.lawyer_applications
where email = 'test@example.com'
  and full_name = 'Test Advocate';
