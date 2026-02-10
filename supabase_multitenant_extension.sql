-- Incremental schema extension for multi-tenant hierarchy, roles, and jurisdictions
-- Safe to run on existing DB (no drops)

-- 1) Extend enums safely
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_enum e ON t.oid = e.enumtypid
    WHERE t.typname = 'user_role' AND e.enumlabel = 'chief_justice'
  ) THEN
    ALTER TYPE user_role ADD VALUE 'chief_justice';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_enum e ON t.oid = e.enumtypid
    WHERE t.typname = 'user_role' AND e.enumlabel = 'presiding_judge'
  ) THEN
    ALTER TYPE user_role ADD VALUE 'presiding_judge';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_enum e ON t.oid = e.enumtypid
    WHERE t.typname = 'user_role' AND e.enumlabel = 'scheduler'
  ) THEN
    ALTER TYPE user_role ADD VALUE 'scheduler';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_enum e ON t.oid = e.enumtypid
    WHERE t.typname = 'case_type' AND e.enumlabel = 'tax'
  ) THEN
    ALTER TYPE case_type ADD VALUE 'tax';
  END IF;
END $$;

-- 2) Jurisdictions and court coverage
CREATE TABLE IF NOT EXISTS public.jurisdictions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  division case_type NOT NULL,
  territory TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.court_jurisdictions (
  court_id UUID REFERENCES public.courts(id) ON DELETE CASCADE,
  jurisdiction_id UUID REFERENCES public.jurisdictions(id) ON DELETE CASCADE,
  PRIMARY KEY (court_id, jurisdiction_id)
);

-- 3) Case transfers and appeals
CREATE TABLE IF NOT EXISTS public.case_transfers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
  from_court_id UUID REFERENCES public.courts(id),
  to_court_id UUID REFERENCES public.courts(id),
  reason TEXT,
  transferred_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.case_appeals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  original_case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
  appellate_court_id UUID REFERENCES public.courts(id),
  status TEXT DEFAULT 'filed',
  filed_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4) Add case jurisdiction reference (nullable for existing data)
ALTER TABLE public.cases
  ADD COLUMN IF NOT EXISTS jurisdiction_id UUID REFERENCES public.jurisdictions(id);

-- 5) Enable RLS on new tables
ALTER TABLE public.jurisdictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.court_jurisdictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_appeals ENABLE ROW LEVEL SECURITY;

-- 6) Basic policies (viewable by staff/admin; public read only for jurisdictions)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'jurisdictions'
  ) THEN
    CREATE POLICY "Jurisdictions are viewable by everyone" ON public.jurisdictions FOR SELECT USING (true);
    CREATE POLICY "Admins manage jurisdictions" ON public.jurisdictions FOR ALL USING (public.get_user_role() = 'admin');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'court_jurisdictions'
  ) THEN
    CREATE POLICY "Court jurisdictions viewable by staff" ON public.court_jurisdictions FOR SELECT USING (public.get_user_role()::text IN ('admin','judge','clerk','chief_justice','presiding_judge','scheduler'));
    CREATE POLICY "Admins manage court jurisdictions" ON public.court_jurisdictions FOR ALL USING (public.get_user_role() = 'admin');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'case_transfers'
  ) THEN
    CREATE POLICY "Transfers viewable by staff" ON public.case_transfers FOR SELECT USING (public.get_user_role()::text IN ('admin','judge','clerk','chief_justice','presiding_judge','scheduler'));
    CREATE POLICY "Admins manage transfers" ON public.case_transfers FOR ALL USING (public.get_user_role() = 'admin');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'case_appeals'
  ) THEN
    CREATE POLICY "Appeals viewable by staff" ON public.case_appeals FOR SELECT USING (public.get_user_role()::text IN ('admin','judge','clerk','chief_justice','presiding_judge','scheduler'));
    CREATE POLICY "Admins manage appeals" ON public.case_appeals FOR ALL USING (public.get_user_role() = 'admin');
  END IF;
END $$;
