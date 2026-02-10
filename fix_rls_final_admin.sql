-- =============================================================================
-- FINAL RLS FIX: Allow Admins to see EVERYTHING
-- =============================================================================

-- Problem: Admins create cases/profiles but can't see them due to strict court_id checks.
-- Solution: Admin role overrides all court_id checks.

-- 1. Helper function (using JWT metadata for speed/safety)
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS user_role AS $$
BEGIN
  -- Safe fallback to 'public' if metadata is missing
  RETURN COALESCE((auth.jwt() -> 'user_metadata' ->> 'role')::user_role, 'public');
EXCEPTION WHEN OTHERS THEN
  RETURN 'public'::user_role;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- 2. Drop existing restrictive policies
DROP POLICY IF EXISTS "Courts manageable by admins only" ON public.courts;
DROP POLICY IF EXISTS "Admins view all profiles" ON public.users;
DROP POLICY IF EXISTS "Court staff view colleagues" ON public.users;
DROP POLICY IF EXISTS "Service role manages users" ON public.users;
DROP POLICY IF EXISTS "Public can view open cases basics" ON public.cases;
DROP POLICY IF EXISTS "Judges and Clerks can view all cases in their court" ON public.cases;
DROP POLICY IF EXISTS "Clerks and Admins can create/edit cases" ON public.cases;
DROP POLICY IF EXISTS "Clerks and Admins manage hearings" ON public.hearings;

-- 3. RE-DEFINE POLICIES WITH "ADMIN OVERRIDE"

-- -----------------------------------------------------------------------------
-- TABLE: public.cases
-- -----------------------------------------------------------------------------
-- ADMINS: See ALL cases.
CREATE POLICY "Admins see all cases" ON public.cases
  FOR ALL USING (public.get_user_role() = 'admin');

-- PUBLIC: See non-closed cases (no sentivite data).
CREATE POLICY "Public views open cases" ON public.cases
  FOR SELECT USING (status != 'closed');

-- JUDGES/CLERKS: See cases in THEIR court.
CREATE POLICY "Staff see cases in their court" ON public.cases
  FOR SELECT USING (
    court_id = (SELECT assigned_court_id FROM public.users WHERE id = auth.uid())
    AND public.get_user_role() IN ('judge', 'clerk', 'lawyer')
  );

-- CLERKS: Create/Edit cases.
CREATE POLICY "Clerks manage cases" ON public.cases
  FOR ALL USING (public.get_user_role() = 'clerk');


-- -----------------------------------------------------------------------------
-- TABLE: public.users (Profiles)
-- -----------------------------------------------------------------------------
-- EVERYONE: Read own profile.
CREATE POLICY "Read own profile" ON public.users
  FOR SELECT USING (auth.uid() = id);

-- ADMINS: Manage all profiles.
CREATE POLICY "Admins manage all profiles" ON public.users
  FOR ALL USING (public.get_user_role() = 'admin');

-- STAFF: View colleagues in same court.
CREATE POLICY "Staff view colleagues" ON public.users
  FOR SELECT USING (
    assigned_court_id = (SELECT assigned_court_id FROM public.users WHERE id = auth.uid())
  );


-- -----------------------------------------------------------------------------
-- TABLE: public.courts
-- -----------------------------------------------------------------------------
-- EVERYONE: Read courts (needed for dropdowns).
CREATE POLICY "Read courts" ON public.courts
  FOR SELECT USING (true);

-- ADMINS: Manage courts.
CREATE POLICY "Admins manage courts" ON public.courts
  FOR ALL USING (public.get_user_role() = 'admin');
