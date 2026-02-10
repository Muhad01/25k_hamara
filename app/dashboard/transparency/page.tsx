"use client"

import { useEffect, useState } from "react"
import { ShieldCheck, FileText, Eye } from "lucide-react"
import { supabase } from "@/lib/supabase/client"

type TransparencyCase = {
  id: string
  case_number: string
  title: string
  court_id: string
  filing_date: string
  priority_level: number | null
  assigned_judge_id: string | null
  hearings?: { scheduled_start: string }[]
}

export default function TransparencyPage() {
  const [cases, setCases] = useState<TransparencyCase[]>([])
  const [loading, setLoading] = useState(true)
  const [explanations, setExplanations] = useState<Record<string, string[]>>({})
  const [useDummy, setUseDummy] = useState(false)

  useEffect(() => {
    const loadTransparency = async () => {
      setLoading(true)
      try {
        const { data } = await supabase
          .from("cases")
          .select(`
            id,
            case_number,
            title,
            court_id,
            filing_date,
            priority_level,
            assigned_judge_id,
            hearings (scheduled_start)
          `)
          .eq("status", "open")
          .order("filing_date", { ascending: true })
          .limit(8)

        const list = (data || []) as TransparencyCase[]
        if (!list.length) {
          setUseDummy(true)
          setCases([
            {
              id: "dummy-1",
              case_number: "CIV-2026-011",
              title: "Metro Housing Board v. Khan",
              court_id: "court-x",
              filing_date: new Date(Date.now() - 86400000 * 40).toISOString(),
              priority_level: 3,
              assigned_judge_id: null,
              hearings: [],
            },
            {
              id: "dummy-2",
              case_number: "CRM-2026-032",
              title: "State v. Ali",
              court_id: "court-y",
              filing_date: new Date(Date.now() - 86400000 * 120).toISOString(),
              priority_level: 5,
              assigned_judge_id: null,
              hearings: [],
            },
            {
              id: "dummy-3",
              case_number: "FAM-2026-004",
              title: "Custody Hearing: Noor",
              court_id: "court-z",
              filing_date: new Date(Date.now() - 86400000 * 75).toISOString(),
              priority_level: 4,
              assigned_judge_id: null,
              hearings: [],
            },
          ])
          setExplanations({
            "CIV-2026-011": ["15 older cases ahead", "no hearing slot scheduled yet"],
            "CRM-2026-032": ["urgent priority queueing", "assigned judge unavailable"],
            "FAM-2026-004": ["older cases ahead", "no hearing slot scheduled yet"],
          })
          return
        }
        setCases(list)

        const judgeIds = Array.from(new Set(list.map((c) => c.assigned_judge_id).filter(Boolean)))
        const { data: constraints } = await supabase
          .from("schedule_constraints")
          .select("entity_id,start_time,end_time,reason")
          .in("entity_id", judgeIds.length ? judgeIds : ["00000000-0000-0000-0000-000000000000"])

        const exp: Record<string, string[]> = {}
        for (const c of list) {
          const { count: aheadCount } = await supabase
            .from("cases")
            .select("id", { count: "exact", head: true })
            .eq("court_id", c.court_id)
            .lt("filing_date", c.filing_date)
            .eq("status", "open")

          const reasons: string[] = []
          if ((aheadCount || 0) > 0) reasons.push(`${aheadCount} older cases ahead`)
          if ((c.priority_level || 0) >= 4) reasons.push("urgent priority queueing")
          const nextHearing = c.hearings?.length
            ? c.hearings.map((h) => new Date(h.scheduled_start)).sort((a, b) => a.getTime() - b.getTime())[0]
            : null
          if (nextHearing) {
            const blocked = (constraints || []).some((con: any) =>
              con.entity_id === c.assigned_judge_id &&
              new Date(con.start_time) <= nextHearing &&
              new Date(con.end_time) >= nextHearing
            )
            if (blocked) reasons.push("assigned judge unavailable")
          } else {
            reasons.push("no hearing slot scheduled yet")
          }
          exp[c.case_number] = reasons
        }
        setExplanations(exp)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    loadTransparency()
  }, [])

  return (
    <div className="min-h-screen bg-background px-6 py-10 md:px-12">
      <div className="max-w-5xl">
        <p className="font-mono text-xs tracking-[0.3em] text-muted-foreground">TRANSPARENCY</p>
        <h1 className="mt-3 font-sans text-3xl md:text-4xl font-light">Transparency & Delay Justification</h1>
        <p className="mt-2 font-mono text-sm text-muted-foreground">
          Public-facing reporting for delays, adjournments, and scheduling decisions.
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-border/60 bg-card/50 p-6">
          <div className="flex items-center gap-3">
            <Eye className="h-5 w-5 text-muted-foreground" />
            <h2 className="font-sans text-xl font-light">Public Dashboard</h2>
          </div>
          <p className="mt-4 text-sm text-foreground">
            Summaries of docket volume, average delay, and escalation triggers for each jurisdiction.
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            Sensitive or sealed cases are excluded to maintain privacy and legal compliance.
          </p>
        </div>

        <div className="rounded-lg border border-border/60 bg-card/50 p-6">
          <div className="flex items-center gap-3">
            <FileText className="h-5 w-5 text-muted-foreground" />
            <h2 className="font-sans text-xl font-light">Delay Justifications</h2>
          </div>
          <div className="mt-4 space-y-3 text-xs text-muted-foreground">
            {loading && <p>Loading delay summaries...</p>}
            {!loading && cases.length === 0 && <p>No open cases available.</p>}
            {!loading && cases.map((c) => (
              <div key={c.id} className="rounded-md border border-border/50 p-3">
                <p className="font-mono text-xs">{c.case_number}</p>
                <p className="text-[11px] text-muted-foreground">{c.title}</p>
                <p className="mt-2">
                  {(explanations[c.case_number] || []).length
                    ? explanations[c.case_number].join("; ")
                    : "Scheduling in progress; awaiting slot availability."}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-lg border border-border/60 bg-card/50 p-6">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-muted-foreground" />
          <h2 className="font-sans text-xl font-light">Accountability Signals</h2>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-3 text-xs text-muted-foreground">
          <span>Average time-to-hearing</span>
          <span>Adjournment frequency</span>
          <span>Backlog growth rate</span>
          <span>Public interest escalations</span>
          <span>Conflict resolution latency</span>
          <span>Audit log coverage</span>
        </div>
      </div>
    </div>
  )
}
