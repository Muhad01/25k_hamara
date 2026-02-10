-- Incremental schema extension for transparency & public requests (safe add-only)

CREATE TABLE IF NOT EXISTS public.priority_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
  requester_name TEXT,
  requester_contact TEXT,
  justification TEXT NOT NULL,
  status TEXT DEFAULT 'submitted',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.case_escalations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  status TEXT DEFAULT 'flagged',
  flagged_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.priority_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_escalations ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'priority_requests') THEN
    CREATE POLICY "Public can submit priority requests" ON public.priority_requests FOR INSERT WITH CHECK (true);
    CREATE POLICY "Staff can view priority requests" ON public.priority_requests FOR SELECT USING (public.get_user_role()::text IN ('admin','judge','clerk','scheduler','chief_justice','presiding_judge'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'case_escalations') THEN
    CREATE POLICY "Staff can view escalations" ON public.case_escalations FOR SELECT USING (public.get_user_role()::text IN ('admin','judge','clerk','scheduler','chief_justice','presiding_judge'));
    CREATE POLICY "Admins manage escalations" ON public.case_escalations FOR ALL USING (public.get_user_role() = 'admin');
  END IF;
END $$;
