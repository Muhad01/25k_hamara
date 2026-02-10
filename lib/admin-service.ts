import { supabase } from '@/lib/supabase/client';
import { UserProfile, UserRole } from '@/types/user';

export async function getAllUsers() {
    const { data, error } = await supabase
        .from('users')
        .select(`
            *,
            courts (name)
        `)
        .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
}

export async function getUserById(id: string) {
    const { data, error } = await supabase
        .from('users')
        .select(`
            *,
            courts (id, name)
        `)
        .eq('id', id)
        .single();

    if (error) throw error;
    return data;
}

export async function updateUserProfile(id: string, updates: Partial<UserProfile>) {
    const { data, error } = await supabase
        .from('users')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

    if (error) throw error;
    return data;
}

export async function getAllCourts() {
    const { data, error } = await supabase
        .from('courts')
        .select('*')
        .order('name');

    if (error) throw error;
    return data;
}
