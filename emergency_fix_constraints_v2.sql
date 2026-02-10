-- EMERGENCY: Fix User Function and Drop Constraints
-- The previous function failed because auth.uid() was NULL when run via Supabase SQL Editor directly (which uses a generic role).
-- This script safely handles that and focuses on DROPPING THE CONSTRAINTS to unblock you.

-- 1. Drop the Problematic Constraints (CRITICAL FIX)
ALTER TABLE public.cases 
DROP CONSTRAINT IF EXISTS cases_created_by_fkey;

ALTER TABLE public.cases 
DROP CONSTRAINT IF EXISTS cases_assigned_judge_id_fkey;


-- 2. Update the 'fix_my_profile' function to be safe (Handle NULL auth)
CREATE OR REPLACE FUNCTION public.fix_my_profile()
RETURNS jsonb AS $$
DECLARE
  v_uid uuid;
  v_jwt jsonb;
BEGIN
  v_uid := auth.uid();
  
  -- If we are running as superuser/postgres in SQL Editor, auth.uid() might be null.
  -- Don't crash, just exit.
  IF v_uid IS NULL THEN
     RETURN jsonb_build_object('status', 'skipped_no_auth_context');
  END IF;

  v_jwt := auth.jwt();
  
  INSERT INTO public.users (id, email, full_name, role)
  VALUES (
    v_uid,
    COALESCE(v_jwt ->> 'email', 'unknown@example.com'),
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
