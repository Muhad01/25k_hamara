
import { supabase } from '@/lib/supabase/client';
import { getCurrentUserProfile } from '@/lib/user-service';

export interface Judgment {
    id?: string;
    case_id: string;
    judge_id: string;
    content: string;
    verdict: string;
}

export async function submitJudgment(data: Omit<Judgment, 'judge_id'>) {
    // Ensure the current user has a row in public.users (required for judge_id FK)
    const { error: ensureError } = await supabase.rpc('ensure_profile_exists');
    if (ensureError) console.warn('ensure_profile_exists failed:', ensureError);

    const profile = await getCurrentUserProfile();
    if (!profile) throw new Error('Unauthorized');

    // Insert Judgment
    const { data: judgment, error } = await supabase
        .from('judgments')
        .insert({
            ...data,
            judge_id: profile.id
        })
        .select()
        .single();

    if (error) throw error;

    // Optional: Close the case automatically?
    // Let's ask the user via UI or just update status to 'closed'
    await supabase
        .from('cases')
        .update({ status: 'closed' })
        .eq('id', data.case_id);

    return judgment;
}

export async function getMyPendingCases() {
    const profile = await getCurrentUserProfile();
    if (!profile) throw new Error('Unauthorized: No user profile found');

    let query = supabase
        .from('cases')
        .select('id, case_number, title, assigned_judge_id, status')
        // Treat any non-closed case as “pending” for judgment purposes.
        .neq('status', 'closed');

    const { data, error } = await query;

    if (error) throw error;

    // Debug info
    console.log(`Fetched ${data?.length} eligible cases for judgment`, {
        userId: profile.id,
        role: profile.role,
        sample: data?.[0]
    });

    return data;
}

export async function getAllHearingsForUser() {
    const profile = await getCurrentUserProfile();
    if (!profile) throw new Error('Unauthorized');

    let query = supabase
        .from('hearings')
        .select(`
            *,
            cases (case_number, title, case_type, status, priority_level, created_by, assigned_judge_id)
        `)

    // Filter based on role
    if (profile.role === 'judge') {
        query = query.eq('judge_id', profile.id);
    } else {
        // Clerks/Admins see all hearings in their court? OR just all?
        // Let's keep it simple: Admins see all.
        // Judges see theirs.
    }

    const { data, error } = await query.order('scheduled_start', { ascending: true });
    if (error) throw error;
    return data;
}
