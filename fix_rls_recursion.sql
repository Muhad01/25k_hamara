-- FIX: Infinite Recursion in RLS
-- The error "infinite recursion detected in policy" happens because `get_user_role()`
-- queries `public.users`, and RLS policies on `public.users` call `get_user_role()`.
-- This creates a loop: Query Users -> Check Policy -> Call Function -> Query Users -> Check Policy -> ...

-- 1. DROP THE PROBLEMATIC POLICIES FIRST
DROP POLICY IF EXISTS "Courts manageable by admins only" ON public.courts;
DROP POLICY IF EXISTS "Admins view all profiles" ON public.users;
DROP POLICY IF EXISTS "Court staff view colleagues" ON public.users;
DROP POLICY IF EXISTS "Service role manages users" ON public.users;
DROP POLICY IF EXISTS "Public can view open cases basics" ON public.cases;
DROP POLICY IF EXISTS "Judges and Clerks can view all cases in their court" ON public.cases;
DROP POLICY IF EXISTS "Clerks and Admins can create/edit cases" ON public.cases;
DROP POLICY IF EXISTS "Clerks and Admins manage hearings" ON public.hearings;

-- 2. FIX THE Helper Function to NOT trigger RLS
-- We can bypass RLS inside the function by querying directly given SECURITY DEFINER,
-- but standard SQL queries still respect RLS if not careful.
-- Actually, the issue is that `get_user_role` reads `public.users`, which has policies that call `get_user_role`.

CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS user_role AS $$
DECLARE
  v_role user_role;
BEGIN
  -- We must separate the query to avoid recursion.
  -- Since this function is SECURITY DEFINER, it runs as the owner (superuser).
  -- So we can just select directly.
  -- RLS is usually bypassed for the owner, but let's be safe.
  
  SELECT role INTO v_role FROM public.users WHERE id = auth.uid();
  RETURN v_role;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; 
-- Note: SECURITY DEFINER is crucial here.

-- 3. EXPLICITLY RE-DEFINE POLICIES TO BREAK RECURSION
-- To fix recursion in `public.users` policies, we must NOT use `get_user_role()` inside `public.users` policies
-- if `get_user_role()` reads `public.users`.

-- Solution: For `public.users`, we should rely on `auth.jwt()` which sometimes has role, 
-- OR use a simpler check that doesn't call the function that queries the table itself.

-- Alternative: Since `get_user_role` is SECURITY DEFINER, it bypasses RLS for the query *inside* it. 
-- The recursion happens if the user *calling* the function triggers RLS on the table access.

-- Let's try to rewrite "Admins view all profiles" to avoid the function call if possible,
-- OR accept that `get_user_role` works but we need to ensure the query inside it doesn't loop.
-- The query `SELECT role FROM public.users WHERE id = auth.uid()` is fine IF `public.users` doesn't check policy for *that specific row* lookup? No, it checks policy for ALL lookups.

-- WORKAROUND: Use `auth.users.raw_user_meta_data` for role checks in Policies?
-- This is faster and avoids the join, but data is duplicated.
-- But we want SSOT in `public.users`.

-- REAL FIX:
-- Isolate the admin check.
-- We can add a function `is_admin()` that is highly optimized.

-- Let's re-apply the policies but be careful.
-- Actually, the error `infinite recursion detected` confirms the loop.

-- Strategy A: Allow users to read THEIR OWN role without policy check? NO.
-- Strategy B: Use `auth.jwt() ->> 'role'` ?? No, that's Supabase Auth role (authenticated), not App role.

-- Strategy C: Trusted Metadata.
-- We already strove to put 'role' in metadata in the Trigger! 
-- So `auth.jwt() ->> 'user_metadata'` contains the role!
-- This breaks the loop completely because we don't query `public.users`.

-- RE-DEFINE `get_user_role` to use JWT Metadata instead of Table Query.
-- This is MUCH faster and avoids recursion.

CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS user_role AS $$
BEGIN
  -- Cast jsonb to text, then to enum.
  RETURN (auth.jwt() -> 'user_metadata' ->> 'role')::user_role;
EXCEPTION WHEN OTHERS THEN
  RETURN 'public'::user_role;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- 4. RE-ENABLE POLICIES (Now safe because function reads JWT, not Table)

-- COURTS
CREATE POLICY "Courts manageable by admins only" ON public.courts FOR ALL USING (public.get_user_role() = 'admin');

-- USERS
CREATE POLICY "Admins view all profiles" ON public.users FOR SELECT USING (public.get_user_role() = 'admin');

-- Note: This policy "Court staff view colleagues" might still be heavy but won't recurse on role check.
CREATE POLICY "Court staff view colleagues" ON public.users FOR SELECT USING (
    assigned_court_id = (SELECT assigned_court_id FROM public.users WHERE id = auth.uid()) 
    AND public.get_user_role() IN ('judge', 'clerk', 'admin')
);

CREATE POLICY "Service role manages users" ON public.users FOR ALL USING (public.get_user_role() = 'admin');

-- CASES
CREATE POLICY "Public can view open cases basics" ON public.cases FOR SELECT USING (status != 'closed' OR public.get_user_role() != 'public');
CREATE POLICY "Judges and Clerks can view all cases in their court" ON public.cases FOR SELECT USING (
    court_id = (SELECT assigned_court_id FROM public.users WHERE id = auth.uid())
    AND public.get_user_role() IN ('judge', 'clerk', 'admin')
);
CREATE POLICY "Clerks and Admins can create/edit cases" ON public.cases FOR ALL USING (public.get_user_role() IN ('clerk', 'admin'));

-- HEARINGS
CREATE POLICY "Clerks and Admins manage hearings" ON public.hearings FOR ALL USING (public.get_user_role() IN ('clerk', 'admin'));

