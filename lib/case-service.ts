import { supabase } from '@/lib/supabase/client';
import { getCurrentUserProfile } from '@/lib/user-service';

export interface Case {
    id: string;
    court_id: string;
    case_number: string;
    title: string;
    description: string;
    case_type: 'criminal' | 'civil' | 'family' | 'corporate' | 'constitutional' | 'labor';
    status: 'open' | 'closed' | 'pending' | 'dismissed';
    priority_level: number;
    complexity_score: number;
    filing_date: string;
    assigned_judge_id?: string;
    created_by?: string;
}

export async function getCases() {
    const profile = await getCurrentUserProfile();
    if (!profile) throw new Error('Unauthorized');

    // RLS will handle the filtering, we just select *
    const { data, error } = await supabase
        .from('cases')
        .select(`
      *,
      courts (name),
      assigned_judge:users!assigned_judge_id (full_name)
    `)
        .order('filing_date', { ascending: false });

    if (error) throw error;
    return data;
}

export async function getCaseDetails(id: string) {
    const { data, error } = await supabase
        .from('cases')
        .select(`
            *,
            courts (name),
            assigned_judge:users!assigned_judge_id (full_name, id),
            documents (*),
            hearings (*)
        `)
        .eq('id', id)
        .single();

    if (error) throw error;
    return data;
}

export async function createCase(caseData: Partial<Case>) {
    // 1. Ensure Profile Exists to avoid FK errors
    try {
        const { error: ensureError } = await supabase.rpc('ensure_profile_exists');
        if (ensureError) console.error("ensure_profile_exists failed:", ensureError);
    } catch (e) {
        console.error("RPC ensure_profile_exists failed", e);
    }

    // 2. Fetch Profile
    let profile = await getCurrentUserProfile();

    if (!profile) {
        console.warn("createCase: Profile not found even after ensure_profile_exists. Retrying fetch...");
        profile = await getCurrentUserProfile();
    }

    if (!profile) {
        console.error("createCase: User Unauthorized! Profile fetch still failed.");
        throw new Error('Unauthorized: Could not fetch user profile.');
    }

    console.log("createCase: Creating case for user:", profile.id, "Role:", profile.role);

    // Automatically set court_id from the user's profile if they are staff
    // Or if admin, they must provide it.
    let courtId = caseData.court_id;

    if (!courtId && profile.assigned_court_id) {
        courtId = profile.assigned_court_id;
    }

    if (!courtId) {
        // Fallback for admins who didn't select a court (should validate in UI)
        // For now, let's just use the first court if admin (HACK for demo)
        // or throw error. Ideally Admin selects it.
        // throw new Error("Court ID is required");
        const { data: courts } = await supabase.from('courts').select('id').limit(1).single();
        if (courts) courtId = courts.id;
    }

    const { data, error } = await supabase
        .from('cases')
        .insert({
            ...caseData,
            court_id: courtId,
            created_by: profile.id,
            status: 'open', // Default
            filing_date: caseData.filing_date || new Date().toISOString()
        })
        .select()
        .single();

    if (error) throw error;
    return data;
}
