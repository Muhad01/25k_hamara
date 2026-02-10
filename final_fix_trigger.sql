-- =============================================================================
-- FINAL TRIGGER FIX: Handle every possible edge case
-- =============================================================================

-- 1. DROP TRIGGER and FUNCTION completely to start fresh
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user;

-- 2. CREATE FUNCTION with extreme logging and safety
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_role_str text;
  v_role user_role;
BEGIN
  -- Log the incoming call
  RAISE NOTICE 'Trigger handle_new_user called for user email: %', new.email;
  RAISE NOTICE 'Raw Metadata: %', new.raw_user_meta_data;

  -- Step 1: Extract Role String (handle Missing/Null)
  v_role_str := COALESCE(new.raw_user_meta_data->>'role', 'public');
  RAISE NOTICE 'Extracted Role String: %', v_role_str;
  
  -- Step 2: Normalize (lowercase, trim)
  v_role_str := lower(trim(v_role_str));
  RAISE NOTICE 'Normalized Role String: %', v_role_str;

  -- Step 3: Attempt Cast with EXCEPTION handling
  BEGIN
    v_role := v_role_str::user_role;
    RAISE NOTICE 'Successfully Cast to Enum: %', v_role;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Cast Failed for value: %, falling back to public', v_role_str;
    v_role := 'public';
  END;

  -- Step 4: INSERT with explicit columns
  -- Wrap inside BEGIN/EXCEPTION to catch UNIQUE violations specifically
  BEGIN
    INSERT INTO public.users (id, email, full_name, role)
    VALUES (
      new.id, 
      new.email, 
      COALESCE(new.raw_user_meta_data->>'full_name', 'New User'), 
      v_role
    );
    RAISE NOTICE 'Insert successful for ID: %', new.id;
  EXCEPTION WHEN unique_violation THEN
    -- This handles the race condition or previous partial failure
    RAISE NOTICE 'User already exists in public.users, skipping insert.';
    -- Optionally update the existing record?
    -- UPDATE public.users SET role = v_role WHERE id = new.id;
  WHEN OTHERS THEN
    -- Log the detailed error
    RAISE EXCEPTION 'Failed to insert into public.users: % %', SQLERRM, SQLSTATE;
  END;
  
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. RE-CREATE TRIGGER
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 4. CLEANUP: Delete the problematic user if exists to allow fresh signup
-- Replace 'admin@system.com' with the email you are trying to sign up with if needed
-- DELETE FROM auth.users WHERE email = 'admin@example.com';
