-- Incremental judge governance extension (safe add-only)

-- 1) Judge leave calendar
CREATE TABLE IF NOT EXISTS public.judge_leave (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  judge_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2) Recusal & bias tracking
CREATE TABLE IF NOT EXISTS public.judge_recusals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  judge_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3) Party relationships (family / financial)
CREATE TABLE IF NOT EXISTS public.party_relationships (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  party_id UUID REFERENCES public.parties(id) ON DELETE CASCADE,
  related_party_id UUID REFERENCES public.parties(id) ON DELETE CASCADE,
  relationship_type TEXT NOT NULL, -- family, financial, corporate, etc.
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4) Judge financial interests
CREATE TABLE IF NOT EXISTS public.judge_financial_interests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  judge_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  entity_name TEXT NOT NULL,
  details TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5) Workload guardrails / caps
CREATE TABLE IF NOT EXISTS public.judge_workload_caps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  judge_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  max_pending_cases INTEGER DEFAULT 0,
  max_complex_cases INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.judge_leave ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.judge_recusals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.party_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.judge_financial_interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.judge_workload_caps ENABLE ROW LEVEL SECURITY;

-- Policies (viewable by staff)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'judge_leave') THEN
    CREATE POLICY "Judge leave viewable by staff" ON public.judge_leave FOR SELECT USING (public.get_user_role()::text IN ('admin','judge','clerk','scheduler','chief_justice','presiding_judge'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'judge_recusals') THEN
    CREATE POLICY "Judge recusals viewable by staff" ON public.judge_recusals FOR SELECT USING (public.get_user_role()::text IN ('admin','judge','clerk','scheduler','chief_justice','presiding_judge'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'party_relationships') THEN
    CREATE POLICY "Party relationships viewable by staff" ON public.party_relationships FOR SELECT USING (public.get_user_role()::text IN ('admin','judge','clerk','scheduler','chief_justice','presiding_judge'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'judge_financial_interests') THEN
    CREATE POLICY "Judge financial interests viewable by staff" ON public.judge_financial_interests FOR SELECT USING (public.get_user_role()::text IN ('admin','judge','clerk','scheduler','chief_justice','presiding_judge'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'judge_workload_caps') THEN
    CREATE POLICY "Judge workload caps viewable by staff" ON public.judge_workload_caps FOR SELECT USING (public.get_user_role()::text IN ('admin','judge','clerk','scheduler','chief_justice','presiding_judge'));
  END IF;
END $$;
