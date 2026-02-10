-- =============================================================================
-- DEBUG DATA GENERATION SCRIPT
-- =============================================================================

-- This script ensures there is at least one Court, one Judge, and one Case visible.

-- 1. Ensure Courts Exist (Upsert)
INSERT INTO public.courts (id, name, type, location)
VALUES 
    ('c0000000-0000-0000-0000-000000000001', 'Supreme Court', 'supreme', 'Capitol City')
ON CONFLICT (id) DO NOTHING;

-- 2. Create a Dummy Case (Upsert) link to user (if exists, or null)
INSERT INTO public.cases (
    id,
    court_id,
    case_number,
    title,
    description,
    case_type,
    status,
    file_path,
    priority_level,
    complexity_score,
    filing_date
)
VALUES 
    (
        'a0000000-0000-0000-0000-000000000001', 
        'c0000000-0000-0000-0000-000000000001',
        'DEBUG-001', 
        'Test Case for Visibility', 
        'This case was inserted by the debug script to verify RLS policies.',
        'civil',
        'open',
        '/files/debug-001.pdf',
        5,
        1,
        NOW()
    )
ON CONFLICT (id) DO NOTHING;


-- 3. ENSURE COURTS ARE VISIBLE (RLS)
-- Drop restrictive policies on courts
DROP POLICY IF EXISTS "Read courts" ON public.courts;
DROP POLICY IF EXISTS "Admins manage courts" ON public.courts;

-- Create permissive policy for courts
CREATE POLICY "Allow All Read Courts" ON public.courts
FOR SELECT USING (true);


-- 4. ENSURE USERS ARE VISIBLE (RLS)
-- Drop restrictive policies on users
DROP POLICY IF EXISTS "Read own profile" ON public.users;
DROP POLICY IF EXISTS "Admins manage all profiles" ON public.users;
DROP POLICY IF EXISTS "Staff view colleagues" ON public.users;

-- Create permissive policy for users (so you can see 'assigned_judge')
CREATE POLICY "Allow All Read Users" ON public.users
FOR SELECT USING (true);
