-- =============================================================================
-- MOCK DATA GENERATION SCRIPT
-- WARNING: This script inserts directly into tables.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. COURTS
-- -----------------------------------------------------------------------------
-- We use a DO block to insert data and capture IDs for later use if needed,
-- but for simplicity in this script we will use CTEs or direct inserts.

INSERT INTO public.courts (id, name, type, location)
VALUES
  ('c0000000-0000-0000-0000-000000000001', 'Supreme Court of Metro', 'supreme', 'Metro City'),
  ('c0000000-0000-0000-0000-000000000002', 'High Court of North District', 'high', 'North District'),
  ('c0000000-0000-0000-0000-000000000003', 'District Court of Downtown', 'district', 'Downtown')
ON CONFLICT (id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 2. USERS (MOCKED VIA AUTH.USERS)
-- -----------------------------------------------------------------------------
-- IMPORTANT: Inserting into auth.users usually requires superuser rights.
-- If this fails, create these users manually in Supabase Dashboard with password "password123".
-- The IDs here are hardcoded to link to public.users.

-- We will attempt to insert only if they don't exist.
-- Note: 'encrypted_password' below is a dummy bcrypt hash for "password123"
-- $2a$10$abcdef... is just a placeholder. In reality, Supabase handles hashing.
-- FOR MOCKING: We will assume the user creates these accounts via UI or we insert into public.users
-- BUT public.users has FK to auth.users.
-- STRATEGY: We will creating 'fake' entries in linked public.users assuming you have
-- manually created users with THESE EXACT EMAILS via the Dashboard.
-- OR: We just insert standard mock data for 'public' tables and assume you will
-- update 'assigned_judge_id' later.

-- HOWEVER, to make the dashboard look good immediately, let's insert some placeholder
-- rows into public.users that might reference a '0000...' ID if FK constraints allow?
-- No, FK constraints are strict.

-- BETTER APPROACH:
-- Please run this script AFTER causing the users to exist.
-- SINCE I CANNOT KNOW YOUR AUTH USER IDs, I will use a DO block to look them up by email
-- or create them if possible.

-- ... Actually, for a pure SQL script to run in Supabase SQL editor:
-- We can Insert into auth.users.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
  judge_id UUID := '00000000-0000-0000-0000-000000000001';
  lawyer_id UUID := '00000000-0000-0000-0000-000000000002';
  clerk_id UUID := '00000000-0000-0000-0000-000000000003';
  admin_id UUID := '00000000-0000-0000-0000-000000000004';
  court_id UUID := 'c0000000-0000-0000-0000-000000000003'; -- District Court
BEGIN
  -- 1. Create Mock Auth Users (Password: password123)
  -- Note: This is a hack for dev/test environments.
  
  -- Judge
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'judge@court.com') THEN
    INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, role, is_super_admin)
    VALUES (judge_id, '00000000-0000-0000-0000-000000000000', 'judge@court.com', crypt('password123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Hon. Sarah Justice", "role":"judge"}', now(), now(), 'authenticated', false);
  END IF;

  -- Lawyer
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'lawyer@firm.com') THEN
    INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, role, is_super_admin)
    VALUES (lawyer_id, '00000000-0000-0000-0000-000000000000', 'lawyer@firm.com', crypt('password123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Atticus Finch", "role":"lawyer"}', now(), now(), 'authenticated', false);
  END IF;

  -- Clerk
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'clerk@court.com') THEN
    INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, role, is_super_admin)
    VALUES (clerk_id, '00000000-0000-0000-0000-000000000000', 'clerk@court.com', crypt('password123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Clerk Kent", "role":"clerk"}', now(), now(), 'authenticated', false);
  END IF;

  -- Admin
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'admin@system.com') THEN
    INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, role, is_super_admin)
    VALUES (admin_id, '00000000-0000-0000-0000-000000000000', 'admin@system.com', crypt('password123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Sys Admin", "role":"admin"}', now(), now(), 'authenticated', false);
  END IF;

  -- 2. Update Public Profiles
  -- Because our trigger 'handle_new_user' might have fired (or not, depending on trigger timing/method),
  -- we ensure the public.users table has the correct specific details (like assigned_court_id).
  
  -- Upsert Judge
  INSERT INTO public.users (id, email, full_name, role, specialization, assigned_court_id)
  VALUES (judge_id, 'judge@court.com', 'Hon. Sarah Justice', 'judge', ARRAY['Family', 'Civil'], court_id)
  ON CONFLICT (id) DO UPDATE SET role = 'judge', assigned_court_id = EXCLUDED.assigned_court_id, specialization = EXCLUDED.specialization;

  -- Upsert Lawyer
  INSERT INTO public.users (id, email, full_name, role, specialization)
  VALUES (lawyer_id, 'lawyer@firm.com', 'Atticus Finch', 'lawyer', ARRAY['Criminal'])
  ON CONFLICT (id) DO UPDATE SET role = 'lawyer';

  -- Upsert Clerk
  INSERT INTO public.users (id, email, full_name, role, assigned_court_id)
  VALUES (clerk_id, 'clerk@court.com', 'Clerk Kent', 'clerk', court_id)
  ON CONFLICT (id) DO UPDATE SET role = 'clerk', assigned_court_id = EXCLUDED.assigned_court_id;

  -- Upsert Admin
  INSERT INTO public.users (id, email, full_name, role)
  VALUES (admin_id, 'admin@system.com', 'Sys Admin', 'admin')
  ON CONFLICT (id) DO UPDATE SET role = 'admin';

END $$;

-- -----------------------------------------------------------------------------
-- 3. CASES & HEARINGS
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  court_id UUID := 'c0000000-0000-0000-0000-000000000003';
  judge_id UUID := '00000000-0000-0000-0000-000000000001';
  lawyer_id UUID := '00000000-0000-0000-0000-000000000002';
  case1_id UUID := uuid_generate_v4();
  case2_id UUID := uuid_generate_v4();
  case3_id UUID := uuid_generate_v4();
BEGIN
  -- Insert Cases
  INSERT INTO public.cases (id, court_id, case_number, title, description, case_type, status, priority_level, complexity_score, assigned_judge_id, created_by)
  VALUES
  (case1_id, court_id, 'CIV-2024-001', 'Smith vs. Jones', 'Property dispute regarding boundary lines.', 'civil', 'open', 3, 4, judge_id, lawyer_id),
  (case2_id, court_id, 'CRM-2024-042', 'State vs. Doe', 'Alleged theft of motor vehicle.', 'criminal', 'pending', 5, 2, judge_id, lawyer_id),
  (case3_id, court_id, 'FAM-2024-105', 'Custody Hearing: Green', 'Child custody arrangement review.', 'family', 'open', 4, 7, judge_id, lawyer_id);

  -- Insert Hearings
  INSERT INTO public.hearings (case_id, judge_id, courtroom, hearing_type, scheduled_start, scheduled_end, outcome, status)
  VALUES
  (case1_id, judge_id, 'Courtroom 3A', 'preliminary', NOW() + INTERVAL '2 days', NOW() + INTERVAL '2 days 2 hours', NULL, 'scheduled'),
  (case2_id, judge_id, 'Courtroom 3A', 'trial', NOW() + INTERVAL '5 days', NOW() + INTERVAL '5 days 4 hours', NULL, 'scheduled'),
  (case3_id, judge_id, 'Chambers', 'motion', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day 1 hour', 'Adjourned', 'completed');

  -- Link Lawyer to Cases
  INSERT INTO public.case_lawyers (case_id, lawyer_id, role)
  VALUES
  (case1_id, lawyer_id, 'lead'),
  (case2_id, lawyer_id, 'lead'),
  (case3_id, lawyer_id, 'lead')
  ON CONFLICT DO NOTHING;

  -- Insert Schedule Constraints (Blocked slots)
  INSERT INTO public.schedule_constraints (entity_id, constraint_type, reason, start_time, end_time)
  VALUES
  (judge_id, 'vacation', 'Judicial training', NOW() + INTERVAL '3 days 13 hours', NOW() + INTERVAL '3 days 16 hours'),
  (judge_id, 'recusal', 'Recusal window', NOW() + INTERVAL '6 days 9 hours', NOW() + INTERVAL '6 days 11 hours')
  ON CONFLICT DO NOTHING;

  -- Insert Documents
  INSERT INTO public.documents (case_id, uploader_id, file_name, file_url, file_type, document_category)
  VALUES
  (case1_id, lawyer_id, 'plaint_initial.pdf', 'https://example.com/doc1.pdf', 'application/pdf', 'evidence'),
  (case2_id, lawyer_id, 'police_report.pdf', 'https://example.com/doc2.pdf', 'application/pdf', 'evidence');

END $$;

