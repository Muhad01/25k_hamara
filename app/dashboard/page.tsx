
"use client"

import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import { useRouter } from "next/navigation"
import {
  BarChart3,
  ShieldCheck,
  RefreshCw
} from "lucide-react"
import { CustomCursor } from "@/components/custom-cursor"
import { SmoothScroll } from "@/components/smooth-scroll"
import { supabase } from "@/lib/supabase/client"
import { UserRole } from "@/types/user"
import {
  AdminDashboard,
  ClerkDashboard,
  JudgeDashboard,
  LawyerDashboard,
  PublicDashboard
} from "@/components/dashboard/role-views"
import { Button } from "@/components/ui/button"


export default function DashboardPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [userRole, setUserRole] = useState<UserRole | null>(null)
  const [debugInfo, setDebugInfo] = useState<any>(null)

  const fetchProfile = async () => {
    setLoading(true)
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession()

      if (sessionError || !session) {
        console.log("No session found, redirecting to login")
        router.push("/login")
        return
      }

      console.log("Session found:", session.user.id)

      // 1. Try to get profile from DB
      const { data: profile, error: profileError } = await supabase
        .from("users")
        .select("*")
        .eq("id", session.user.id)
        .single()

      if (profileError) {
        console.error("Profile fetch error:", profileError)
        setDebugInfo({ error: profileError.message, uid: session.user.id })
        // If profile missing, maybe use metadata as fallback?
        const metaRole = session.user.user_metadata?.role
        if (metaRole) {
          console.log("Using metadata fallback role:", metaRole)
          setUserRole(metaRole)
        } else {
          setUserRole('public')
        }
      } else {
        console.log("Profile loaded:", profile)
        setDebugInfo({ profile })
        setUserRole(profile.role)
      }

    } catch (e) {
      console.error("Unexpected error:", e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProfile()

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        router.push('/login')
      }
    })

    return () => {
      authListener.subscription.unsubscribe()
    }
  }, [router])

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background text-foreground">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-t-2 border-primary"></div>
          <p className="font-mono text-sm tracking-widest animate-pulse">LOADING PROFILE...</p>
        </div>
      </div>
    )
  }

  return (
    <SmoothScroll>
      <CustomCursor />
      <div className="relative min-h-screen w-full overflow-hidden bg-background">
        <motion.header
          initial={{ y: -60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="relative z-10 border-b border-border/50 bg-background/80 backdrop-blur-sm"
        >
          <div className="flex flex-col gap-4 px-6 py-6 md:flex-row md:items-center md:justify-between md:px-12">
            <div>
              <p className="font-mono text-xs tracking-[0.3em] text-muted-foreground">CONSOLE</p>
              <h1 className="font-sans text-3xl md:text-4xl font-light tracking-tight">
                Court Scheduling Overview
              </h1>
              <p className="font-mono text-xs text-muted-foreground mt-2">
                Explainable scheduling across jurisdiction, docket, and hearing constraints.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="sm" onClick={fetchProfile} title="Refresh Profile">
                <RefreshCw className="h-4 w-4" />
              </Button>
              {userRole && (
                <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[10px] font-mono tracking-widest uppercase ${userRole === 'admin' ? 'border-primary/50 text-primary bg-primary/10' : 'border-border/60 text-muted-foreground'
                  }`}>
                  <ShieldCheck className="h-3 w-3" />
                  {userRole} VIEW
                </span>
              )}
              <span className="inline-flex items-center gap-2 rounded-full border border-border/60 px-3 py-1 text-[10px] font-mono tracking-widest text-muted-foreground">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                SYSTEM READY
              </span>
            </div>
          </div>
        </motion.header>

        {/* DEBUG PANEL (Visible if public view persists) */}
        {userRole === 'public' && (
          <div className="bg-yellow-500/10 border-b border-yellow-500/20 px-12 py-2 text-xs font-mono text-yellow-500 flex justify-between">
            <span>⚠ DEBUG: You are seeing Public View. Profile Role: {debugInfo?.profile?.role || 'null'}.</span>
            <span>User ID: {debugInfo?.uid || '...'}</span>
          </div>
        )}

        <div className="relative z-10 px-6 py-8 md:px-12 md:py-12">
          {userRole === 'admin' && <AdminDashboard />}
          {userRole === 'judge' && <JudgeDashboard />}
          {userRole === 'lawyer' && <LawyerDashboard />}
          {userRole === 'clerk' && <ClerkDashboard />}
          {(userRole === 'public' || !userRole) && <PublicDashboard />}
        </div>
      </div>
    </SmoothScroll>
  )
}
