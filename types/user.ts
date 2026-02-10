export type UserRole = 'admin' | 'judge' | 'lawyer' | 'clerk' | 'public';

export interface UserProfile {
    id: string;
    email: string;
    full_name: string;
    role: UserRole;
    specialization?: string[];
    assigned_court_id?: string;
    avatar_url?: string;
    created_at: string;
    updated_at: string;
    courts?: {
        name: string;
    };
}
