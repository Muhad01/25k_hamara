-- Create Judgments Table
CREATE TABLE IF NOT EXISTS public.judgments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
    judge_id UUID REFERENCES public.users(id),
    content TEXT NOT NULL,
    verdict TEXT, -- e.g. 'Allowed', 'Dismissed', 'Guilty', 'Not Guilty'
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS
ALTER TABLE public.judgments ENABLE ROW LEVEL SECURITY;

-- Policy: Everyone can read judgments
CREATE POLICY "Public read judgments" ON public.judgments 
FOR SELECT USING (true);

-- Policy: Judges can create/edit judgments for their cases
CREATE POLICY "Judges manage judgments" ON public.judgments 
FOR ALL USING (
    auth.uid() = judge_id 
    OR 
    public.get_user_role() = 'admin'
);
