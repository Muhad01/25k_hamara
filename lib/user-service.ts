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
