-- =============================================================================
-- FIX: Update Trigger for Role Assignment with Debugging
-- =============================================================================

-- 1. Drop the existing trigger first to ensure cleaner update
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- 2. Update the function to correctly handle metadata and default role
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_role user_role;
  v_metadata_role text;
BEGIN
  -- Extract role from metadata, default to 'public' if missing or invalid
  v_metadata_role := new.raw_user_meta_data->>'role';
  
  -- Log the received role for debugging (can check in Postgres logs)
  RAISE NOTICE 'New User Signup: Email=%, RawRole=%', new.email, v_metadata_role;

  -- Ensure lowercase and trim, then safer cast
  BEGIN
    -- This handles "Admin", "ADMIN", "  admin  " -> "admin"
    v_role := lower(trim(v_metadata_role))::user_role;
  EXCEPTION WHEN OTHERS THEN
    -- If invalid value (e.g. 'hacker'), fallback to public
    RAISE NOTICE 'Invalid Role Cast: Falling back to public';
    v_role := 'public';
  END;

  INSERT INTO public.users (id, email, full_name, role)
  VALUES (
    new.id, 
    new.email, 
    new.raw_user_meta_data->>'full_name', 
    v_role
  );
  
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Re-create the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
