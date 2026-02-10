-- Add adjournments + document RLS policies (safe add-only)

CREATE TABLE IF NOT EXISTS public.adjournments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  hearing_id UUID REFERENCES public.hearings(id) ON DELETE CASCADE,
  case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  requested_by UUID REFERENCES public.users(id),
  requested_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.adjournments ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'adjournments') THEN
    CREATE POLICY "Adjournments viewable by staff" ON public.adjournments FOR SELECT USING (public.get_user_role()::text IN ('admin','judge','clerk','scheduler','chief_justice','presiding_judge'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'documents') THEN
    CREATE POLICY "Documents viewable by staff" ON public.documents FOR SELECT USING (public.get_user_role()::text IN ('admin','judge','clerk','scheduler','chief_justice','presiding_judge'));
  END IF;
END $$;
