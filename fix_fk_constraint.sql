-- =============================================================================
-- FIX FOREIGN KEY CONSTRAINT BUG
-- =============================================================================

-- PROBLEM:
-- The 'created_by' FK on 'cases' points to 'public.users(id)'.
-- Sometimes a new user signs up in Auth but the Trigger FAILS (or is slow) to create the 'public.users' record.
-- If the UI then tries to Create a Case using the Auth ID, the FK constraint fails because
-- the ID does not exist in 'public.users' yet.

-- SOLUTION part 1: Ensure User Exists
-- We will create a function that ensures the user record exists before any operation that requires it.
-- This is a "Just In Time" provisioning.

CREATE OR REPLACE FUNCTION public.ensure_user_exists()
RETURNS void AS $$
DECLARE
  v_uid uuid;
  v_email text;
  v_meta jsonb;
BEGIN
  v_uid := auth.uid();
  v_email := auth.jwt() ->> 'email';
  v_meta := auth.jwt() -> 'user_metadata';
  
  -- Check if user exists in public.users
  IF NOT EXISTS (SELECT 1 FROM public.users WHERE id = v_uid) THEN
    -- Debug Log
    RAISE NOTICE 'ensure_user_exists: Creating missing user record for %', v_uid;
    
    INSERT INTO public.users (id, email, full_name, role)
    VALUES (
      v_uid,
      v_email,
      COALESCE(v_meta->>'full_name', 'User'),
      COALESCE((v_meta->>'role')::user_role, 'public')
    )
    ON CONFLICT (id) DO NOTHING; -- Handle race conditions
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- SOLUTION part 2: Trigger on Case Insert?
-- Ideally we call this from the Client or Service, but we can't easily.
-- Let's just make the FK nullable or deferrable? No, data integrity is important.

-- BETTER SOLUTION:
-- Modify the 'handle_new_user' trigger to be absolutely bulletproof (we did this).
-- But if it failed previously, specific users might be broken.

-- IMMEDIATE FIX FOR CURRENT USER:
-- Run this block to fix YOUR specific user (the one logged in running the query won't help if run in SQL editor).
-- So let's make a generic "Fix Me" function that anyone can call.

CREATE OR REPLACE FUNCTION public.fix_my_profile()
RETURNS jsonb AS $$
DECLARE
  v_uid uuid;
  v_jwt jsonb;
BEGIN
  v_uid := auth.uid();
  v_jwt := auth.jwt();
  
  INSERT INTO public.users (id, email, full_name, role)
  VALUES (
    v_uid,
    v_jwt ->> 'email',
    COALESCE(v_jwt -> 'user_metadata' ->> 'full_name', 'Repaired User'),
    COALESCE((v_jwt -> 'user_metadata' ->> 'role')::user_role, 'public')
  )
  ON CONFLICT (id) DO UPDATE
  SET 
    email = EXCLUDED.email,
    role = EXCLUDED.role;
    
  RETURN jsonb_build_object('status', 'fixed', 'id', v_uid);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute to everyone
GRANT EXECUTE ON FUNCTION public.fix_my_profile() TO authenticated, anon;
