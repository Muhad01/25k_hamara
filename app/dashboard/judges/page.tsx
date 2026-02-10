"use client"

import { useEffect, useState } from "react"
import { Users, BarChart3, ShieldCheck } from "lucide-react"
import { supabase } from "@/lib/supabase/client"

export default function JudgesPage() {
  const [leaveRows, setLeaveRows] = useState<any[]>([])
  const [recusals, setRecusals] = useState<any[]>([])
  const [interests, setInterests] = useState<any[]>([])
  const [caps, setCaps] = useState<any[]>([])

  useEffect(() => {
    const load = async () => {
      const { data: leaveData } = await supabase
        .from("judge_leave")
        .select("id, start_time, end_time, reason, judge:users!judge_leave_judge_id_fkey (full_name)")
        .order("start_time", { ascending: false })
        .limit(20)

      const { data: recusalData } = await supabase
        .from("judge_recusals")
        .select("id, reason, created_at, case_id, judge:users!judge_recusals_judge_id_fkey (full_name)")
        .order("created_at", { ascending: false })
        .limit(20)

      const { data: interestData } = await supabase
        .from("judge_financial_interests")
        .select("id, entity_name, details, created_at, judge:users!judge_financial_interests_judge_id_fkey (full_name)")
        .order("created_at", { ascending: false })
        .limit(20)

      const { data: capsData } = await supabase
        .from("judge_workload_caps")
        .select("id, max_pending_cases, max_complex_cases, created_at, judge:users!judge_workload_caps_judge_id_fkey (full_name)")
        .order("created_at", { ascending: false })
        .limit(20)

      setLeaveRows(leaveData || [])
      setRecusals(recusalData || [])
      setInterests(interestData || [])
      setCaps(capsData || [])
    }

    load()
  }, [])

  return (
    <div className="min-h-screen bg-background px-6 py-10 md:px-12">
      <div className="max-w-5xl">
        <p className="font-mono text-xs tracking-[0.3em] text-muted-foreground">JUDGES</p>
        <h1 className="mt-3 font-sans text-3xl md:text-4xl font-light">Judges & Workload</h1>
        <p className="mt-2 font-mono text-sm text-muted-foreground">
          Balance expertise, workload, and recusal rules across the docket.
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-border/60 bg-card/50 p-6">
          <div className="flex items-center gap-3">
            <Users className="h-5 w-5 text-muted-foreground" />
            <h2 className="font-sans text-xl font-light">Workload Snapshot</h2>
          </div>
          <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
            <li>15 judges active across Metro District Court.</li>
            <li>Median caseload: 142 cases per judge.</li>
            <li>2 judges flagged for overload risk.</li>
          </ul>
        </div>

        <div className="rounded-lg border border-border/60 bg-card/50 p-6">
          <div className="flex items-center gap-3">
            <BarChart3 className="h-5 w-5 text-muted-foreground" />
            <h2 className="font-sans text-xl font-light">Expertise Alignment</h2>
          </div>
          <p className="mt-4 text-sm text-foreground">
            Assignments prioritize judge expertise while preserving fairness and jurisdictional boundaries.
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            Explainability records detail why each case is matched to a judge, including recusal checks.
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-border/60 bg-card/50 p-6">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-muted-foreground" />
            <h2 className="font-sans text-xl font-light">Recusal & Bias Management</h2>
          </div>
          <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
            <li>Recusal lists are enforced before scheduling hearings.</li>
            <li>Bias flags trigger secondary review and transparency notes.</li>
            <li>Overrides require justification and approval workflow.</li>
          </ul>
        </div>

        <div className="rounded-lg border border-border/60 bg-card/50 p-6">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-muted-foreground" />
            <h2 className="font-sans text-xl font-light">Governance Controls</h2>
          </div>
          <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
            <li>Leave calendar: `judge_leave`.</li>
            <li>Recusal records: `judge_recusals`.</li>
            <li>Financial interests: `judge_financial_interests`.</li>
            <li>Workload caps: `judge_workload_caps`.</li>
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">
            These tables power conflict detection and assignment safeguards.
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-border/60 bg-card/50 p-6">
          <h3 className="text-sm font-mono tracking-widest uppercase text-muted-foreground">Leave Calendar</h3>
          <div className="mt-4 space-y-2 text-xs text-muted-foreground">
            {leaveRows.length === 0 && <p>No leave records.</p>}
            {leaveRows.map((l) => (
              <div key={l.id} className="border border-border/50 rounded-md p-2">
                <p className="font-medium">{l.judge?.full_name || "Judge"}</p>
                <p>{new Date(l.start_time).toLocaleDateString()} → {new Date(l.end_time).toLocaleDateString()}</p>
                <p>{l.reason || "No reason provided"}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-border/60 bg-card/50 p-6">
          <h3 className="text-sm font-mono tracking-widest uppercase text-muted-foreground">Recusal Records</h3>
          <div className="mt-4 space-y-2 text-xs text-muted-foreground">
            {recusals.length === 0 && <p>No recusal records.</p>}
            {recusals.map((r) => (
              <div key={r.id} className="border border-border/50 rounded-md p-2">
                <p className="font-medium">{r.judge?.full_name || "Judge"}</p>
                <p>Case ID: {r.case_id}</p>
                <p>{r.reason}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-border/60 bg-card/50 p-6">
          <h3 className="text-sm font-mono tracking-widest uppercase text-muted-foreground">Financial Interests</h3>
          <div className="mt-4 space-y-2 text-xs text-muted-foreground">
            {interests.length === 0 && <p>No financial interests recorded.</p>}
            {interests.map((i) => (
              <div key={i.id} className="border border-border/50 rounded-md p-2">
                <p className="font-medium">{i.judge?.full_name || "Judge"}</p>
                <p>{i.entity_name}</p>
                {i.details && <p>{i.details}</p>}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-border/60 bg-card/50 p-6">
          <h3 className="text-sm font-mono tracking-widest uppercase text-muted-foreground">Workload Caps</h3>
          <div className="mt-4 space-y-2 text-xs text-muted-foreground">
            {caps.length === 0 && <p>No workload caps set.</p>}
            {caps.map((c) => (
              <div key={c.id} className="border border-border/50 rounded-md p-2">
                <p className="font-medium">{c.judge?.full_name || "Judge"}</p>
                <p>Max pending: {c.max_pending_cases}</p>
                <p>Max complex: {c.max_complex_cases}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
