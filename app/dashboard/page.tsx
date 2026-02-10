"use client"

import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertTriangle,
  BarChart3,
  CalendarDays,
  FileText,
  ShieldCheck,
  Users,
} from "lucide-react"
import { CustomCursor } from "@/components/custom-cursor"
import { SmoothScroll } from "@/components/smooth-scroll"
import { supabase } from "@/lib/supabase/client"

const stats = [
  {
    label: "Active docket",
    value: "2,143 cases",
    meta: "District + High Court",
  },
  {
    label: "Hearings this week",
    value: "128",
    meta: "10 courtrooms",
  },
  {
    label: "Adjournments flagged",
    value: "19",
    meta: "Needs justification",
  },
  {
    label: "Conflicts unresolved",
    value: "7",
    meta: "Judge availability",
  },
]

const actions = [
  {
    label: "Review Docket",
    href: "/dashboard/docket",
    icon: FileText,
    desc: "Case intake, jurisdiction, lifecycle",
  },
  {
    label: "Run Scheduling",
    href: "/dashboard/schedule",
    icon: CalendarDays,
    desc: "Generate hearing slots",
  },
  {
    label: "Resolve Conflicts",
    href: "/dashboard/conflicts",
    icon: AlertTriangle,
    desc: "Conflicts + overrides",
  },
  {
    label: "Transparency View",
    href: "/dashboard/transparency",
    icon: ShieldCheck,
    desc: "Delay justifications",
  },
  {
    label: "Judge Workload",
    href: "/dashboard/judges",
    icon: Users,
    desc: "Expertise + recusals",
  },
]

export default function DashboardPage() {
  const router = useRouter()
  const [checkingSession, setCheckingSession] = useState(true)

  useEffect(() => {
    let mounted = true
    const checkSession = async () => {
      const { data, error } = await supabase.auth.getSession()
      if (!mounted) return
      if (error || !data.session) {
        router.push("/login")
        return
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
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
                className="rounded-lg border border-border/60 bg-card/50 p-5 backdrop-blur-sm"
              >
                <p className="font-mono text-[10px] tracking-[0.3em] text-muted-foreground">{stat.label}</p>
                <p className="mt-3 text-2xl font-sans font-light text-foreground">{stat.value}</p>
                <p className="mt-2 font-mono text-xs text-muted-foreground">{stat.meta}</p>
              </motion.div>
            ))}
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-3">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="xl:col-span-2 rounded-lg border border-border/60 bg-card/50 p-6 backdrop-blur-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-mono text-xs tracking-[0.3em] text-muted-foreground">EXPLAINABILITY</p>
                  <h2 className="font-sans text-2xl font-light mt-2">Scheduling Snapshot</h2>
                </div>
                <CalendarDays className="h-5 w-5 text-muted-foreground" />
              </div>
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <div className="rounded-md border border-border/50 bg-background/40 p-4">
                  <p className="font-mono text-[10px] tracking-widest text-muted-foreground">CASE C-2026-0412</p>
                  <p className="mt-3 text-sm text-foreground">
                    Hearing scheduled for February 18, 2026 in Courtroom 3.
                  </p>
                  <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
                    <li>Assigned to Judge A. Malik based on tax law expertise.</li>
                    <li>Respects jurisdictional boundary for Metro District Court.</li>
                    <li>Avoids adjournment by aligning counsel availability window.</li>
                  </ul>
                </div>
                <div className="rounded-md border border-border/50 bg-background/40 p-4">
                  <p className="font-mono text-[10px] tracking-widest text-muted-foreground">CASE C-2026-0398</p>
                  <p className="mt-3 text-sm text-foreground">
                    Adjournment flagged due to witness conflict on February 14, 2026.
                  </p>
                  <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
                    <li>Conflict detected with Judge recusal list for related matter.</li>
                    <li>Proposed swap with Case C-2026-0409 to keep docket pace.</li>
                    <li>Delay justification drafted for transparency dashboard.</li>
                  </ul>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="rounded-lg border border-border/60 bg-card/50 p-6 backdrop-blur-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-mono text-xs tracking-[0.3em] text-muted-foreground">CONSTRAINTS</p>
                  <h2 className="font-sans text-2xl font-light mt-2">Hard Limits</h2>
                </div>
                <AlertTriangle className="h-5 w-5 text-muted-foreground" />
              </div>
              <ul className="mt-6 space-y-3 text-xs text-muted-foreground">
                <li className="flex items-center justify-between">
                  <span>Judge availability & recusals</span>
                  <span className="text-emerald-400">Met</span>
                </li>
                <li className="flex items-center justify-between">
                  <span>Courtroom capacity</span>
                  <span className="text-emerald-400">Met</span>
                </li>
                <li className="flex items-center justify-between">
                  <span>Statutory time limits</span>
                  <span className="text-amber-400">At risk</span>
                </li>
                <li className="flex items-center justify-between">
                  <span>Jurisdictional boundaries</span>
                  <span className="text-emerald-400">Met</span>
                </li>
              </ul>
              <div className="mt-6 rounded-md border border-border/50 bg-background/40 p-4">
                <p className="font-mono text-[10px] tracking-widest text-muted-foreground">NEXT ACTION</p>
                <p className="mt-2 text-sm text-foreground">
                  Rebalance hearings for Courtroom 7 to keep statutory limits within 30 days.
                </p>
              </div>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.45 }}
            className="mt-8 rounded-lg border border-border/60 bg-card/50 p-6 backdrop-blur-sm"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-xs tracking-[0.3em] text-muted-foreground">QUICK ACTIONS</p>
                <h2 className="font-sans text-2xl font-light mt-2">Operational Shortcuts</h2>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
              {actions.map((action) => {
                const Icon = action.icon
                return (
                  <Link key={action.label} href={action.href}>
                    <motion.div
                      whileHover={{ y: -4 }}
                      className="h-full rounded-lg border border-border/60 bg-background/40 p-4 transition-shadow"
                    >
                      <div className="flex items-center gap-3">
                        <div className="rounded-md border border-border/50 bg-muted/30 p-2">
                          <Icon className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="font-mono text-xs tracking-widest text-foreground">{action.label}</p>
                          <p className="font-mono text-[10px] text-muted-foreground">{action.desc}</p>
                        </div>
                      </div>
                    </motion.div>
                  </Link>
                )
              })}
            </div>
          </motion.div>
        </div>
      </div>
    </SmoothScroll>
  )
}
