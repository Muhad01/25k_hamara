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

async function attachJudgeInfo<T extends { assigned_judge_id?: string | null }>(cases: T[]) {
    const judgeIds = Array.from(
        new Set(
            cases
                .map(c => c.assigned_judge_id)
                .filter((id): id is string => !!id)
        )
    );

    if (judgeIds.length === 0) {
        return cases;
    }

    const { data: judges, error: judgesError } = await supabase
        .from('users')
        .select('id, full_name')
        .in('id', judgeIds);

    if (judgesError || !judges) {
        console.error("attachJudgeInfo: Failed to fetch judges:", judgesError);
        return cases;
    }

    const judgeMap = Object.fromEntries(
        judges.map(j => [j.id, j.full_name as string | null])
    );

    return cases.map(c => ({
        ...c,
        assigned_judge: judgeMap[c.assigned_judge_id ?? ""]
            ? { full_name: judgeMap[c.assigned_judge_id as string] }
            : undefined
    }));
}

export async function getCases() {
    const profile = await getCurrentUserProfile();
    if (!profile) throw new Error('Unauthorized');

    // RLS will handle the filtering, we just select *
    const { data, error } = await supabase
        .from('cases')
        .select(`
      *,
      courts (name)
    `)
        .order('filing_date', { ascending: false });

    if (error) throw error;
    const baseCases = data || [];
    return attachJudgeInfo(baseCases);
}

export async function getCaseDetails(id: string) {
    const { data, error } = await supabase
        .from('cases')
        .select(`
            *,
            courts (name),
            jurisdictions (name, division, territory),
            documents (*),
            hearings (*),
            adjournments (
                id,
                reason,
                requested_at
            ),
            case_status_history (
                id,
                stage,
                status_note,
                changed_at,
                changed_by
            ),
            case_links:case_links!case_links_case_id_fkey (
                id,
                link_type,
                related_case_id,
                created_at
            ),
            case_parties (
                id,
                role,
                parties (id, full_name, party_type)
            ),
            case_lawyers (
                id,
                role,
                lawyers (
                    id,
                    full_name,
                    law_firms (id, name),
                    lawyer_conflicts (id, conflict_type, details),
                    lawyer_unavailability (id, start_time, end_time, reason)
                )
            ),
            case_transfers (
                id,
                reason,
                transferred_at,
                from_court:courts!case_transfers_from_court_id_fkey (name),
                to_court:courts!case_transfers_to_court_id_fkey (name)
            ),
            case_appeals (
                id,
                status,
                filed_at,
                appellate_court:courts!case_appeals_appellate_court_id_fkey (name)
            )
        `)
        .eq('id', id)
        .single();

    if (error) throw error;
    if (!data) return data;

    const [enriched] = await attachJudgeInfo([data]);
    return enriched || data;
}

export async function getJudgesWithMetrics() {
    const { data, error } = await supabase
        .from('users')
        .select(`
            id,
            full_name,
            specialization,
            assigned_court_id,
            judge_metrics (
                disposal_rate,
                experience_years,
                current_workload,
                avg_complexity_handled,
                performance_score
            )
        `)
        .eq('role', 'judge');

    if (error) throw error;
    return data || [];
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
