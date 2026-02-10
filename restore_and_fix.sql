-- =============================================================================
-- RESTORE RELATIONSHIPS & FIX USER CREATION
-- =============================================================================

-- 1. We MUST restore the foreign keys for the Join Queries (select ... users(...)) to work.
-- Without these, Supabase/PostgREST doesn't know how to link 'cases' to 'users'.

ALTER TABLE public.cases 
ADD CONSTRAINT cases_assigned_judge_id_fkey 
FOREIGN KEY (assigned_judge_id) 
REFERENCES public.users(id);

ALTER TABLE public.cases 
ADD CONSTRAINT cases_created_by_fkey 
FOREIGN KEY (created_by) 
REFERENCES public.users(id);


-- 2. FIX THE INSERTION ISSUE
-- The reason insertion failed is because your User ID wasn't in 'public.users'.
-- We need a bulletproof way to insert it.

-- This function is designed to be called from the Frontend (App)
-- It uses the logged-in user's JWT to creates their profile if it's missing.
CREATE OR REPLACE FUNCTION public.ensure_profile_exists()
RETURNS jsonb AS $$
DECLARE
  v_uid uuid;
  v_jwt jsonb;
  v_email text;
  v_name text;
  v_role user_role;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Not authenticated');
  END IF;

  v_jwt := auth.jwt();
  v_email := v_jwt ->> 'email';
  v_name := COALESCE(v_jwt -> 'user_metadata' ->> 'full_name', 'User');
  
  -- Try to parse role, default to public
  BEGIN
    v_role := (v_jwt -> 'user_metadata' ->> 'role')::user_role;
  EXCEPTION WHEN OTHERS THEN
    v_role := 'public';
  END;

  -- Upsert the user
  INSERT INTO public.users (id, email, full_name, role)
  VALUES (v_uid, v_email, v_name, v_role)
  ON CONFLICT (id) DO NOTHING;
  
  RETURN jsonb_build_object('status', 'ok', 'id', v_uid);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.ensure_profile_exists() TO authenticated;
