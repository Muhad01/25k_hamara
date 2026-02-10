"use client"

import { useEffect, useMemo, useState } from "react"
import { Users, BarChart3, ShieldCheck } from "lucide-react"
import { supabase } from "@/lib/supabase/client"

type JudgeMetricRow = {
  judge_id: string
  disposal_rate: number | null
  experience_years: number | null
  current_workload: number | null
  avg_complexity_handled: number | null
  performance_score: number | null
  judge: {
    full_name: string | null
    specialization: string[] | null
  } | null
}

export default function JudgesPage() {
  const [metrics, setMetrics] = useState<JudgeMetricRow[]>([])
  const [leaveRows, setLeaveRows] = useState<any[]>([])
  const [recusals, setRecusals] = useState<any[]>([])
  const [interests, setInterests] = useState<any[]>([])
  const [caps, setCaps] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        // Judge metrics + joined profile
        const { data: metricData } = await supabase
          .from("judge_metrics")
          .select(`
            judge_id,
            disposal_rate,
            experience_years,
            current_workload,
            avg_complexity_handled,
            performance_score,
            judge:users!judge_metrics_judge_id_fkey (
              full_name,
              specialization
            )
          `)

        // Governance tables – these may or may not exist; ignore failures
        const [{ data: leaveData }, { data: recusalData }, { data: interestData }, { data: capsData }] =
          await Promise.all([
            supabase
              .from("judge_leave")
              .select("id, start_time, end_time, reason, judge:users!judge_leave_judge_id_fkey (full_name)")
              .order("start_time", { ascending: false })
              .limit(20)
              .throwOnError(false),
            supabase
              .from("judge_recusals")
              .select("id, reason, created_at, case_id, judge:users!judge_recusals_judge_id_fkey (full_name)")
              .order("created_at", { ascending: false })
              .limit(20)
              .throwOnError(false),
            supabase
              .from("judge_financial_interests")
              .select("id, entity_name, details, created_at, judge:users!judge_financial_interests_judge_id_fkey (full_name)")
              .order("created_at", { ascending: false })
              .limit(20)
              .throwOnError(false),
            supabase
              .from("judge_workload_caps")
              .select("id, max_pending_cases, max_complex_cases, created_at, judge:users!judge_workload_caps_judge_id_fkey (full_name)")
              .order("created_at", { ascending: false })
              .limit(20)
              .throwOnError(false),
          ])

        setMetrics((metricData as JudgeMetricRow[]) || [])
        setLeaveRows(leaveData || [])
        setRecusals(recusalData || [])
        setInterests(interestData || [])
        setCaps(capsData || [])
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [])

  const summary = useMemo(() => {
    if (!metrics.length) {
      return {
        totalJudges: 0,
        medianCaseload: 0,
        overloadCount: 0,
        specializations: [] as { name: string; count: number }[],
      }
    }

    const workloads = metrics
      .map((m) => m.current_workload ?? 0)
      .sort((a, b) => a - b)
    const mid = Math.floor(workloads.length / 2)
    const medianCaseload =
      workloads.length % 2 === 0
        ? Math.round((workloads[mid - 1] + workloads[mid]) / 2)
        : workloads[mid]

    const overloadCount = metrics.filter(
      (m) => (m.current_workload ?? 0) > medianCaseload * 1.5
    ).length

    const specMap = new Map<string, number>()
    metrics.forEach((m) => {
      ;(m.judge?.specialization || []).forEach((s) => {
        const key = s.toLowerCase()
        specMap.set(key, (specMap.get(key) || 0) + 1)
      })
    })

    const specializations = Array.from(specMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)

    return {
      totalJudges: metrics.length,
      medianCaseload,
      overloadCount,
      specializations,
    }
  }, [metrics])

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
            {loading && <li>Loading judge metrics...</li>}
            {!loading && (
              <>
                <li>{summary.totalJudges} judges with active metrics.</li>
                <li>Median caseload: {summary.medianCaseload} pending cases per judge.</li>
                <li>{summary.overloadCount} judges currently above 1.5× median workload.</li>
              </>
            )}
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
            Specialization breakdown (from profiles):
          </p>
          <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
            {summary.specializations.length === 0 && <li>No specialization data recorded yet.</li>}
            {summary.specializations.map((s) => (
              <li key={s.name}>
                <span className="font-mono uppercase">{s.name}</span>: {s.count} judge{s.count === 1 ? "" : "s"}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-border/60 bg-card/50 p-6">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-muted-foreground" />
            <h2 className="font-sans text-xl font-light">Recusal & Bias Management</h2>
          </div>
          <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
            <li>Recusal and financial-interest records are enforced before scheduling hearings.</li>
            <li>Bias flags can be surfaced in the conflict graph for secondary review.</li>
            <li>Manual overrides should carry written justification for auditability.</li>
          </ul>
        </div>

        <div className="rounded-lg border border-border/60 bg-card/50 p-6">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-muted-foreground" />
            <h2 className="font-sans text-xl font-light">Governance Controls</h2>
          </div>
          <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
            <li>Leave calendar: <code className="text-[11px]">judge_leave</code>.</li>
            <li>Recusal records: <code className="text-[11px]">judge_recusals</code>.</li>
            <li>Financial interests: <code className="text-[11px]">judge_financial_interests</code>.</li>
            <li>Workload caps: <code className="text-[11px]">judge_workload_caps</code>.</li>
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">
            These tables backstop conflict detection and workload balancing in the scheduler.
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
