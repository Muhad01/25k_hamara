-- Add judge_metrics table and seed with mock judge if present

CREATE TABLE IF NOT EXISTS public.judge_metrics (
    judge_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
    disposal_rate NUMERIC(5,2) DEFAULT 0.00,
    experience_years INTEGER DEFAULT 0,
    current_workload INTEGER DEFAULT 0,
    avg_complexity_handled NUMERIC(4,2) DEFAULT 0.00,
    performance_score NUMERIC(4,2) DEFAULT 0.00,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.judge_metrics ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'judge_metrics'
  ) THEN
    CREATE POLICY "Judges can view own metrics" ON public.judge_metrics FOR SELECT USING (auth.uid() = judge_id);
    CREATE POLICY "Admins view all judge metrics" ON public.judge_metrics FOR SELECT USING (public.get_user_role() = 'admin');
    CREATE POLICY "Admins manage judge metrics" ON public.judge_metrics FOR ALL USING (public.get_user_role() = 'admin');
  END IF;
END $$;

-- Seed metrics for mock judge if exists
INSERT INTO public.judge_metrics (judge_id, disposal_rate, experience_years, current_workload, avg_complexity_handled, performance_score)
SELECT id, 18.50, 12, 42, 6.80, 8.7
FROM public.users
WHERE email = 'judge@court.com'
ON CONFLICT (judge_id) DO NOTHING;

-- Seed metrics for any existing judge users
INSERT INTO public.judge_metrics (judge_id, disposal_rate, experience_years, current_workload, avg_complexity_handled, performance_score)
SELECT
  id,
  14.00,
  6,
  28,
  5.20,
  7.4
FROM public.users
WHERE role = 'judge'
ON CONFLICT (judge_id) DO NOTHING;
