-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
-- Enable pgvector extension for using the VECTOR type
CREATE EXTENSION IF NOT EXISTS "vector";

-- -----------------------------------------------------------------------------
-- 1. ENUMS
-- -----------------------------------------------------------------------------
CREATE TYPE user_role AS ENUM ('admin', 'judge', 'lawyer', 'clerk', 'public', 'chief_justice', 'presiding_judge', 'scheduler');
CREATE TYPE court_type AS ENUM ('supreme', 'high', 'district');
CREATE TYPE case_status AS ENUM ('open', 'closed', 'pending', 'dismissed');
CREATE TYPE case_type AS ENUM ('criminal', 'civil', 'family', 'corporate', 'constitutional', 'labor');
CREATE TYPE hearing_type AS ENUM ('preliminary', 'trial', 'sentencing', 'motion', 'appeal');

-- -----------------------------------------------------------------------------
-- 2. TABLES
-- -----------------------------------------------------------------------------

-- Courts: Multi-tenant entities
CREATE TABLE public.courts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    type court_type NOT NULL,
    location TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Jurisdictions: Divisions and territorial boundaries
CREATE TABLE public.jurisdictions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    court_id UUID REFERENCES public.courts(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    division case_type NOT NULL,
    territory TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Users/Profiles linked to Supabase Auth
CREATE TABLE public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT,
    role user_role DEFAULT 'public',
    specialization TEXT[], -- e.g. ['Criminal', 'Family']
    assigned_court_id UUID REFERENCES public.courts(id),
    signing_public_key TEXT,
    signing_key_alg TEXT,
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Judge Metrics: Judge-specific features linked to users
CREATE TABLE public.judge_metrics (
    judge_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
    disposal_rate NUMERIC(5,2) DEFAULT 0.00, -- cases/month or normalized rate
    experience_years INTEGER DEFAULT 0,
    current_workload INTEGER DEFAULT 0, -- active cases
    avg_complexity_handled NUMERIC(4,2) DEFAULT 0.00,
    performance_score NUMERIC(4,2) DEFAULT 0.00,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Cases: Central entity
CREATE TABLE public.cases (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    court_id UUID REFERENCES public.courts(id) NOT NULL,
    case_number TEXT NOT NULL, -- Format: CR-2024-001
    title TEXT NOT NULL,
    description TEXT,
    case_type case_type NOT NULL,
    status case_status DEFAULT 'open',
    priority_level INTEGER DEFAULT 1, -- 1 (Low) to 5 (High)
    complexity_score INTEGER DEFAULT 5, -- 1 to 10
    filing_date DATE DEFAULT CURRENT_DATE,
    assigned_judge_id UUID REFERENCES public.users(id),
    created_by UUID REFERENCES public.users(id),
    jurisdiction_id UUID REFERENCES public.jurisdictions(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(court_id, case_number)
);

-- Case Documents (Evidence, Filings, Judgments)
CREATE TABLE public.documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
    uploader_id UUID REFERENCES public.users(id),
    file_name TEXT NOT NULL,
    file_url TEXT NOT NULL,
    file_type TEXT, -- e.g. 'application/pdf'
    document_category TEXT, -- 'judgment', 'evidence', 'petition'
    embedding VECTOR(1536), -- For semantic search (pgvector req)
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Document Versions: Hash chain for tamper-evident versioning
CREATE TABLE public.document_versions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID REFERENCES public.documents(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL,
    content_hash TEXT NOT NULL,
    previous_hash TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(document_id, version_number)
);

-- Document Signatures: Web Crypto signatures for authenticity
CREATE TABLE public.document_signatures (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID REFERENCES public.documents(id) ON DELETE CASCADE,
    signer_id UUID REFERENCES public.users(id),
    payload_hash TEXT NOT NULL,
    signature TEXT NOT NULL,
    algorithm TEXT NOT NULL,
    signed_at TIMESTAMPTZ DEFAULT NOW()
);

-- Hearings: Detailed schedule events
CREATE TABLE public.hearings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
    judge_id UUID REFERENCES public.users(id),
    courtroom TEXT,
    hearing_type hearing_type DEFAULT 'trial',
    scheduled_start TIMESTAMPTZ NOT NULL,
    scheduled_end TIMESTAMPTZ NOT NULL,
    actual_start TIMESTAMPTZ,
    actual_end TIMESTAMPTZ,
    outcome TEXT, -- e.g., 'Adjourned', 'Judgment Reserved'
    status TEXT DEFAULT 'scheduled', -- 'scheduled', 'completed', 'cancelled'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Case Transfers: Cross-court movement
CREATE TABLE public.case_transfers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
    from_court_id UUID REFERENCES public.courts(id),
    to_court_id UUID REFERENCES public.courts(id),
    reason TEXT,
    transferred_at TIMESTAMPTZ DEFAULT NOW()
);

-- Case Appeals: Appellate tracking
CREATE TABLE public.case_appeals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
    appellate_court_id UUID REFERENCES public.courts(id),
    status TEXT DEFAULT 'filed',
    filed_at TIMESTAMPTZ DEFAULT NOW()
);

-- Case Lawyers: Link cases to lawyers for accurate filtering/conflict checks
CREATE TABLE public.case_lawyers (
    case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
    lawyer_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    role TEXT, -- e.g., 'lead', 'co-counsel'
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (case_id, lawyer_id)
);

-- Constraints: For scheduling engine (Availability)
CREATE TABLE public.schedule_constraints (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    constraint_type TEXT NOT NULL, -- 'vacation', 'medical', 'recusal'
    reason TEXT,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS)
-- -----------------------------------------------------------------------------

ALTER TABLE public.courts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.judge_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jurisdictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hearings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_appeals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_signatures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.case_lawyers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_constraints ENABLE ROW LEVEL SECURITY;

-- Helper Function: Check user role
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS user_role AS $$
BEGIN
  RETURN (SELECT role FROM public.users WHERE id = auth.uid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- POLICIES: COURTS
CREATE POLICY "Courts are viewable by everyone" ON public.courts FOR SELECT USING (true);
CREATE POLICY "Courts manageable by admins only" ON public.courts FOR ALL USING (public.get_user_role() = 'admin');

-- POLICIES: JURISDICTIONS
CREATE POLICY "Jurisdictions are viewable by everyone" ON public.jurisdictions FOR SELECT USING (true);
CREATE POLICY "Jurisdictions manageable by admins" ON public.jurisdictions FOR ALL USING (public.get_user_role() = 'admin');

-- POLICIES: USERS (PROFILES)
CREATE POLICY "Users can view own profile" ON public.users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Admins view all profiles" ON public.users FOR SELECT USING (public.get_user_role() = 'admin');
CREATE POLICY "Court staff view colleagues" ON public.users FOR SELECT USING (
    assigned_court_id = (SELECT assigned_court_id FROM public.users WHERE id = auth.uid()) 
    AND public.get_user_role() IN ('judge', 'clerk', 'admin')
);
-- Allow new registered users to insert their profile (via trigger or client)
CREATE POLICY "Users can update own profile" ON public.users FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.users FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Service role manages users" ON public.users FOR ALL USING (auth.role() = 'service_role');

-- POLICIES: JUDGE METRICS
CREATE POLICY "Judges can view own metrics" ON public.judge_metrics FOR SELECT USING (auth.uid() = judge_id);
CREATE POLICY "Admins view all judge metrics" ON public.judge_metrics FOR SELECT USING (public.get_user_role() = 'admin');
CREATE POLICY "Admins manage judge metrics" ON public.judge_metrics FOR ALL USING (public.get_user_role() = 'admin');

-- POLICIES: CASES
CREATE POLICY "Public can view open cases basics" ON public.cases FOR SELECT USING (status != 'closed' OR public.get_user_role() != 'public');
CREATE POLICY "Judges and Clerks can view all cases in their court" ON public.cases FOR SELECT USING (
    court_id = (SELECT assigned_court_id FROM public.users WHERE id = auth.uid())
    AND public.get_user_role() IN ('judge', 'clerk', 'admin')
);
CREATE POLICY "Clerks and Admins can create/edit cases" ON public.cases FOR ALL USING (public.get_user_role() IN ('clerk', 'admin'));

-- POLICIES: HEARINGS
CREATE POLICY "Hearings are public" ON public.hearings FOR SELECT USING (true);
CREATE POLICY "Clerks and Admins manage hearings" ON public.hearings FOR ALL USING (public.get_user_role() IN ('clerk', 'admin'));

-- POLICIES: CASE TRANSFERS
CREATE POLICY "Case transfers are viewable by staff" ON public.case_transfers FOR SELECT USING (
    public.get_user_role() IN ('judge', 'clerk', 'admin', 'chief_justice', 'presiding_judge', 'scheduler')
);
CREATE POLICY "Admins manage case transfers" ON public.case_transfers FOR ALL USING (public.get_user_role() IN ('admin', 'chief_justice', 'presiding_judge'));

-- POLICIES: CASE APPEALS
CREATE POLICY "Case appeals are viewable by staff" ON public.case_appeals FOR SELECT USING (
    public.get_user_role() IN ('judge', 'clerk', 'admin', 'chief_justice', 'presiding_judge', 'scheduler')
);
CREATE POLICY "Admins manage case appeals" ON public.case_appeals FOR ALL USING (public.get_user_role() IN ('admin', 'chief_justice', 'presiding_judge'));

-- POLICIES: DOCUMENTS
CREATE POLICY "Documents are viewable by staff" ON public.documents FOR SELECT USING (
    public.get_user_role() IN ('judge', 'clerk', 'admin')
);
CREATE POLICY "Judges and Clerks manage documents" ON public.documents FOR ALL USING (
    public.get_user_role() IN ('judge', 'clerk', 'admin')
);

-- POLICIES: DOCUMENT VERSIONS
CREATE POLICY "Document versions are public" ON public.document_versions FOR SELECT USING (true);
CREATE POLICY "Judges and Admins manage document versions" ON public.document_versions FOR ALL USING (
    public.get_user_role() IN ('judge', 'admin')
);

-- POLICIES: DOCUMENT SIGNATURES
CREATE POLICY "Document signatures are public" ON public.document_signatures FOR SELECT USING (true);
CREATE POLICY "Judges and Admins manage document signatures" ON public.document_signatures FOR ALL USING (
    public.get_user_role() IN ('judge', 'admin')
);

-- POLICIES: CASE LAWYERS
CREATE POLICY "Case lawyers are viewable by staff" ON public.case_lawyers FOR SELECT USING (
    public.get_user_role() IN ('judge', 'clerk', 'admin')
);
CREATE POLICY "Lawyers view own case links" ON public.case_lawyers FOR SELECT USING (
    lawyer_id = auth.uid()
);
CREATE POLICY "Clerks and Admins manage case lawyers" ON public.case_lawyers FOR ALL USING (
    public.get_user_role() IN ('clerk', 'admin')
);

-- -----------------------------------------------------------------------------
-- 4. TRIGGERS & AUTOMATION
-- -----------------------------------------------------------------------------

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, role)
  VALUES (new.id, new.email, new.raw_user_meta_data->>'full_name', 'public');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
