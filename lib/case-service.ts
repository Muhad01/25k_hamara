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
    const profile = await getCurrentUserProfile();
    if (!profile) throw new Error('Unauthorized');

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
