-- =============================================================================
-- FIX: Update User Role to ADMIN manually for your testing account
-- REPLACE 'your_email@example.com' with the actual email you signed up with.
-- =============================================================================

-- 1. Update the 'public.users' table
UPDATE public.users 
SET role = 'admin' 
WHERE email = 'dtgamingyoutub@gmail.com'; 
-- ^^^ IMPORTANT: Change this email to the one you used!

-- 2. Update the 'auth.users' metadata (so the token is correct next login)
UPDATE auth.users
SET raw_user_meta_data = 
  jsonb_set(
    COALESCE(raw_user_meta_data, '{}'::jsonb), 
    '{role}', 
    '"admin"'
  )
WHERE email = 'dtgamingyoutub@gmail.com';
-- ^^^ IMPORTANT: Change this email to the one you used!

-- =============================================================================
-- OPTIONAL: Verify the change
-- =============================================================================
-- SELECT email, role FROM public.users WHERE email = 'your_admin_email@example.com';
