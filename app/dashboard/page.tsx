"use client"

import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  BarChart3,
  ShieldCheck,
} from "lucide-react"
import { CustomCursor } from "@/components/custom-cursor"
import { SmoothScroll } from "@/components/smooth-scroll"
import { supabase } from "@/lib/supabase/client"
import { getCurrentUserProfile } from "@/lib/user-service"
import { UserRole } from "@/types/user"
import {
  AdminDashboard,
  ClerkDashboard,
  JudgeDashboard,
  LawyerDashboard,
  PublicDashboard
} from "@/components/dashboard/role-views"



export default function DashboardPage() {
  const router = useRouter()
  const [checkingSession, setCheckingSession] = useState(true)
  const [userRole, setUserRole] = useState<UserRole | null>(null)

  useEffect(() => {
    let mounted = true
    const checkSession = async () => {
      const { data, error } = await supabase.auth.getSession()
      if (!mounted) return
      if (error || !data.session) {
        router.push("/login")
        return
      }

      const profile = await getCurrentUserProfile()
      if (profile) {
        setUserRole(profile.role)
      } else {
        // Fallback if profile doesn't exist yet
        setUserRole('public')
      }

      setCheckingSession(false)
    }

    checkSession()

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        router.push("/login")
        return
      }
      setCheckingSession(false)
    })

    return () => {
      mounted = false
      authListener.subscription.unsubscribe()
    }
  }, [router])

  if (checkingSession) {
    return null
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
              {userRole && (
                <span className="inline-flex items-center gap-2 rounded-full border border-border/60 px-3 py-1 text-[10px] font-mono tracking-widest text-muted-foreground uppercase">
                  <ShieldCheck className="h-3 w-3" />
                  {userRole} VIEW
                </span>
              )}
              <span className="inline-flex items-center gap-2 rounded-full border border-border/60 px-3 py-1 text-[10px] font-mono tracking-widest text-muted-foreground">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                SYSTEM READY
              </span>
              <div className="inline-flex items-center gap-2 rounded-full border border-border/60 px-3 py-1 text-[10px] font-mono tracking-widest text-muted-foreground">
                <BarChart3 className="h-3 w-3" />
                FAIRNESS TRACKING
              </div>
            </div>
          </div>
        </motion.header>

        <div className="relative z-10 px-6 py-8 md:px-12 md:py-12">
          {userRole === 'admin' && <AdminDashboard />}
          {userRole === 'judge' && <JudgeDashboard />}
          {userRole === 'lawyer' && <LawyerDashboard />}
          {userRole === 'clerk' && <ClerkDashboard />}
          {userRole === 'public' && <PublicDashboard />}
        </div>
      </div>
    </SmoothScroll>
  )
}
