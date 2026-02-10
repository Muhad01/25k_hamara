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
  
  -- Cast to enum, fallback to public on error
  BEGIN
    v_role := v_metadata_role::user_role;
  EXCEPTION WHEN OTHERS THEN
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
