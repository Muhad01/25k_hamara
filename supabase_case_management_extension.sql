-- Incremental schema extension for case management (safe add-only)

-- 1) Enums
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid
    WHERE t.typname = 'case_urgency' AND e.enumlabel = 'regular'
  ) THEN
    CREATE TYPE case_urgency AS ENUM ('habeas', 'bail', 'injunction', 'regular');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid
    WHERE t.typname = 'case_stage' AND e.enumlabel = 'filed'
  ) THEN
    CREATE TYPE case_stage AS ENUM ('filed', 'admitted', 'listed', 'hearing', 'reserved', 'judgment', 'archived');
  END IF;
END $$;

-- 2) Cases: add missing fields (nullable to preserve existing data)
ALTER TABLE public.cases
  ADD COLUMN IF NOT EXISTS urgency case_urgency DEFAULT 'regular',
  ADD COLUMN IF NOT EXISTS public_interest_score INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS required_hearing_minutes INTEGER DEFAULT 60,
  ADD COLUMN IF NOT EXISTS current_stage case_stage DEFAULT 'filed';

-- 3) Case status history
CREATE TABLE IF NOT EXISTS public.case_status_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
  stage case_stage NOT NULL,
  status_note TEXT,
  changed_by UUID REFERENCES public.users(id),
  changed_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4) Connected cases
CREATE TABLE IF NOT EXISTS public.case_links (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
  related_case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
  link_type TEXT DEFAULT 'related',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(case_id, related_case_id)
);

-- 5) Parties and lawyers
CREATE TABLE IF NOT EXISTS public.parties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  full_name TEXT NOT NULL,
  party_type TEXT NOT NULL, -- plaintiff, defendant, petitioner, respondent, etc.
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.case_parties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
  party_id UUID REFERENCES public.parties(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(case_id, party_id)
);

CREATE TABLE IF NOT EXISTS public.law_firms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.lawyers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id),
  full_name TEXT NOT NULL,
  firm_id UUID REFERENCES public.law_firms(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.case_lawyers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
  lawyer_id UUID REFERENCES public.lawyers(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'counsel',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(case_id, lawyer_id)
);

-- 6) Lawyer conflicts and unavailability
CREATE TABLE IF NOT EXISTS public.lawyer_conflicts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lawyer_id UUID REFERENCES public.lawyers(id) ON DELETE CASCADE,
  conflict_type TEXT NOT NULL,
  details TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.lawyer_unavailability (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lawyer_id UUID REFERENCES public.lawyers(id) ON DELETE CASCADE,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7) Document versioning (lightweight)
ALTER TABLE public.documents
  ADD COLUMN IF NOT EXISTS version INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS parent_document_id UUID REFERENCES public.documents(id);

-- 8) RLS enable
ALTER TABLE public.case_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_parties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.law_firms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lawyers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_lawyers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lawyer_conflicts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lawyer_unavailability ENABLE ROW LEVEL SECURITY;

-- 9) Basic policies (viewable by staff/admin)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'case_status_history') THEN
    CREATE POLICY "Case history viewable by staff" ON public.case_status_history FOR SELECT USING (public.get_user_role()::text IN ('admin','judge','clerk','scheduler','chief_justice','presiding_judge'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'case_links') THEN
    CREATE POLICY "Case links viewable by staff" ON public.case_links FOR SELECT USING (public.get_user_role()::text IN ('admin','judge','clerk','scheduler','chief_justice','presiding_judge'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'parties') THEN
    CREATE POLICY "Parties viewable by staff" ON public.parties FOR SELECT USING (public.get_user_role()::text IN ('admin','judge','clerk','scheduler','chief_justice','presiding_judge'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'case_parties') THEN
    CREATE POLICY "Case parties viewable by staff" ON public.case_parties FOR SELECT USING (public.get_user_role()::text IN ('admin','judge','clerk','scheduler','chief_justice','presiding_judge'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'law_firms') THEN
    CREATE POLICY "Law firms viewable by staff" ON public.law_firms FOR SELECT USING (public.get_user_role()::text IN ('admin','judge','clerk','scheduler','chief_justice','presiding_judge'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'lawyers') THEN
    CREATE POLICY "Lawyers viewable by staff" ON public.lawyers FOR SELECT USING (public.get_user_role()::text IN ('admin','judge','clerk','scheduler','chief_justice','presiding_judge'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'case_lawyers') THEN
    CREATE POLICY "Case lawyers viewable by staff" ON public.case_lawyers FOR SELECT USING (public.get_user_role()::text IN ('admin','judge','clerk','scheduler','chief_justice','presiding_judge'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'lawyer_conflicts') THEN
    CREATE POLICY "Lawyer conflicts viewable by staff" ON public.lawyer_conflicts FOR SELECT USING (public.get_user_role()::text IN ('admin','judge','clerk','scheduler','chief_justice','presiding_judge'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'lawyer_unavailability') THEN
    CREATE POLICY "Lawyer availability viewable by staff" ON public.lawyer_unavailability FOR SELECT USING (public.get_user_role()::text IN ('admin','judge','clerk','scheduler','chief_justice','presiding_judge'));
  END IF;
END $$;
