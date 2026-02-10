import { supabase } from "@/lib/supabase/client"
import { UserProfile, UserRole } from "@/types/user"

export async function getCurrentUserProfile(): Promise<UserProfile | null> {
    const {
        data: { session },
    } = await supabase.auth.getSession()

    if (!session) return null

    const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("id", session.user.id)
        .single()

    if (error) {
        console.error("Error fetching user profile:", error)

        // Fallback: If we can't read the profile (RLS?), try to construct it from session
        if (session.user.user_metadata) {
            console.warn("Using session metadata as fallback profile due to error.");
            return {
                id: session.user.id,
                email: session.user.email!,
                full_name: session.user.user_metadata.full_name || "User",
                role: session.user.user_metadata.role || 'public',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            } as UserProfile;
        }
        return null
    }

    return data as UserProfile
}

export async function updateUserRole(userId: string, role: UserRole) {
    const { error } = await supabase
        .from("users")
        .update({ role })
        .eq("id", userId)

    if (error) {
        throw error
    }
}
