"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { motion } from "framer-motion"
import { AlertTriangle, RefreshCw, ArrowRight, CheckCircle2, Maximize2, Minimize2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { supabase } from "@/lib/supabase/client"

type CaseRow = {
  id: string
  case_number: string
  title: string
  case_type: string
  assigned_judge_id: string | null
  assigned_judge?: { full_name?: string | null; specialization?: string[] | null }
}

type HearingRow = {
  id: string
  case_id: string
  judge_id: string | null
  courtroom: string | null
  scheduled_start: string
  scheduled_end: string
}

type CaseLawyerRow = {
  id: string
  case_id: string
  lawyer_id: string
  lawyers?: { id: string; full_name: string }
}

type Conflict = {
  id: string
  reason: string
  details: string
  severity: "low" | "medium" | "high"
  involved: string[]
  suggestion: string
}

type GraphNode = {
  id: string
  label: string
  type: "case" | "judge" | "lawyer" | "courtroom"
  x: number
  y: number
}

type GraphEdge = {
  id: string
  from: string
  to: string
  kind: "conflict" | "dependency"
}

export default function ConflictsPage() {
  const [resolving, setResolving] = useState<string | null>(null)
  const [conflicts, setConflicts] = useState<Conflict[]>([])
  const [nodes, setNodes] = useState<GraphNode[]>([])
  const [edges, setEdges] = useState<GraphEdge[]>([])
  const [activeNode, setActiveNode] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [overrideNotes, setOverrideNotes] = useState<Record<string, string>>({})
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [dragging, setDragging] = useState<string | null>(null)
  const rafRef = useRef<number | null>(null)
  const dragOffset = useRef<{ dx: number; dy: number } | null>(null)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const { data: cases, error: casesErr } = await supabase
          .from("cases")
          .select(`
            id,
            case_number,
            title,
            case_type,
            assigned_judge_id
          `)
          .limit(200)

        if (casesErr) throw casesErr

        const judgeIds = Array.from(new Set((cases || []).map(c => c.assigned_judge_id).filter(Boolean)))
        let judgeMap: Record<string, { full_name?: string | null; specialization?: string[] | null }> = {}
        if (judgeIds.length > 0) {
          const { data: judges, error: judgeErr } = await supabase
            .from("users")
            .select("id, full_name, specialization")
            .in("id", judgeIds as string[])
          if (judgeErr) throw judgeErr
          judgeMap = Object.fromEntries((judges || []).map(j => [j.id, { full_name: j.full_name, specialization: j.specialization }]))
        }

        const enrichedCases = (cases || []).map(c => ({
          ...c,
          assigned_judge: c.assigned_judge_id ? judgeMap[c.assigned_judge_id] : undefined
        }))

        const { data: hearings, error: hearingsErr } = await supabase
          .from("hearings")
          .select("id, case_id, judge_id, courtroom, scheduled_start, scheduled_end")
          .limit(400)

        if (hearingsErr) throw hearingsErr

        const { data: caseLawyers, error: lawyersErr } = await supabase
          .from("case_lawyers")
          .select(`
            id,
            case_id,
            lawyer_id,
            lawyers (id, full_name)
          `)
          .limit(400)

        if (lawyersErr) throw lawyersErr

        const { graphNodes, graphEdges, detected } = buildGraphAndConflicts(
          enrichedCases,
          hearings || [],
          caseLawyers || []
        )

        setNodes(graphNodes)
        setEdges(graphEdges)
        setConflicts(detected)
      } catch (err: any) {
        console.error(err)
        setError(err.message || "Failed to load conflicts")
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [])

  const handleAutoResolve = (id: string) => {
    setResolving(id)
    setTimeout(() => {
      setConflicts(prev => prev.filter(c => c.id !== id))
      setResolving(null)
    }, 1500)
  }

  const handleManualOverride = (id: string) => {
    const note = overrideNotes[id]?.trim()
    if (!note) return
    setConflicts(prev => prev.filter(c => c.id !== id))
  }

  const highlightedEdges = useMemo(() => {
    if (!activeNode) return new Set<string>()
    return new Set(edges.filter(e => e.from === activeNode || e.to === activeNode).map(e => e.id))
  }, [activeNode, edges])

  const handleNodeDown = (id: string, e: React.MouseEvent<SVGGElement>) => {
    const svg = (e.currentTarget.ownerSVGElement as SVGSVGElement)
    const rect = svg.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const node = nodes.find(n => n.id === id)
    if (node) {
      dragOffset.current = { dx: node.x - x, dy: node.y - y }
    }
    setDragging(id)
  }

  const handleMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!dragging) return
    const svg = e.currentTarget
    const rect = svg.getBoundingClientRect()
    const x = e.clientX - rect.left + (dragOffset.current?.dx || 0)
    const y = e.clientY - rect.top + (dragOffset.current?.dy || 0)
    setNodes(prev => prev.map(n => (n.id === dragging ? { ...n, x, y } : n)))
  }

  const stopDrag = () => {
    setDragging(null)
    dragOffset.current = null
  }

  useEffect(() => {
    if (nodes.length === 0) return
    const width = isFullscreen ? window.innerWidth - 48 : 860
    const height = isFullscreen ? window.innerHeight - 96 : 360

    const anchors = {
      case: width * 0.18,
      judge: width * 0.45,
      lawyer: width * 0.55,
      courtroom: width * 0.82,
    }

    const tick = () => {
      setNodes(prev => {
        const next = prev.map(n => ({ ...n }))
        for (let i = 0; i < next.length; i += 1) {
          const a = next[i]
          // Anchor force to type column
          const ax = anchors[a.type]
          const ay = a.y
          a.x += (ax - a.x) * 0.03
          a.y = clamp(ay, 20, height - 20)

          // Repulsion
          for (let j = i + 1; j < next.length; j += 1) {
            const b = next[j]
            const dx = a.x - b.x
            const dy = a.y - b.y
            const dist = Math.sqrt(dx * dx + dy * dy) || 1
            const minDist = 22
            if (dist < minDist) {
              const push = (minDist - dist) / dist * 0.5
              a.x += dx * push
              a.y += dy * push
              b.x -= dx * push
              b.y -= dy * push
            }
          }
        }
        return next
      })
      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [nodes.length, isFullscreen])

  return (
    <div className="space-y-8 p-8 md:p-12 max-w-5xl mx-auto">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3 text-amber-500">
          <AlertTriangle className="h-8 w-8" />
          <h1 className="text-3xl font-light tracking-tight text-foreground">Schedule Conflicts</h1>
        </div>
        <p className="text-muted-foreground mt-1 text-sm font-mono">
          AI Detection System found {conflicts.length} scheduling issues requiring attention.
        </p>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-muted-foreground">
          <div className="h-4 w-4 animate-spin rounded-full border-t-2 border-primary"></div>
          <span>Analyzing conflicts...</span>
        </div>
      )}

      {error && (
        <Card>
          <CardContent className="p-4 text-sm text-destructive">{error}</CardContent>
        </Card>
      )}

      {!loading && !error && conflicts.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-emerald-500/20 bg-emerald-500/5 rounded-lg">
          <CheckCircle2 className="h-16 w-16 text-emerald-500 mb-4" />
          <h2 className="text-xl font-medium text-emerald-600">All Clear!</h2>
          <p className="text-emerald-600/80">No scheduling conflicts detected at this time.</p>
        </div>
      ) : (
        <div className="grid gap-6">
          <Card className="border border-border/40">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-mono tracking-widest uppercase text-muted-foreground">Conflict Graph</CardTitle>
                  <CardDescription>Cases, judges, lawyers, and courtrooms with conflict edges (red) and dependencies (blue).</CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsFullscreen(v => !v)}
                  className="gap-2"
                >
                  {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                  {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className={`relative w-full rounded-lg border border-border/50 bg-muted/20 overflow-hidden ${isFullscreen ? "fixed inset-6 z-50 h-[calc(100vh-3rem)] w-[calc(100vw-3rem)] bg-background" : "h-[360px]"}`}>
                <svg
                  className="absolute inset-0 w-full h-full"
                  onMouseMove={handleMove}
                  onMouseUp={stopDrag}
                  onMouseLeave={stopDrag}
                >
                  {edges.map((e) => {
                    const from = nodes.find(n => n.id === e.from)
                    const to = nodes.find(n => n.id === e.to)
                    if (!from || !to) return null
                    const isActive = highlightedEdges.has(e.id)
                    const color = e.kind === "conflict" ? "#ef4444" : "#3b82f6"
                    return (
                      <line
                        key={e.id}
                        x1={from.x}
                        y1={from.y}
                        x2={to.x}
                        y2={to.y}
                        stroke={color}
                        strokeWidth={isActive ? 2.5 : 1.2}
                        opacity={isActive || !activeNode ? 0.9 : 0.25}
                      />
                    )
                  })}
                  {nodes.map((n) => (
                    <g
                      key={n.id}
                      transform={`translate(${n.x}, ${n.y})`}
                      onMouseDown={(e) => handleNodeDown(n.id, e)}
                      onClick={() => setActiveNode(n.id)}
                      style={{ cursor: "pointer" }}
                    >
                      <circle
                        r={n.type === "case" ? 8 : 6}
                        fill={
                          n.type === "case"
                            ? "#111827"
                            : n.type === "judge"
                            ? "#10b981"
                            : n.type === "lawyer"
                            ? "#f59e0b"
                            : "#6366f1"
                        }
                        opacity={activeNode && activeNode !== n.id ? 0.6 : 1}
                      />
                      {isFullscreen && (
                        <text x={10} y={4} fontSize={10} fill="currentColor" className="text-muted-foreground">
                          {n.label}
                        </text>
                      )}
                    </g>
                  ))}
                </svg>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground mt-3">
                <span className="inline-flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full bg-emerald-500" /> Judge</span>
                <span className="inline-flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full bg-amber-500" /> Lawyer</span>
                <span className="inline-flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full bg-indigo-500" /> Courtroom</span>
                <span className="inline-flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full bg-gray-900" /> Case</span>
                <span className="inline-flex items-center gap-1"><span className="inline-block h-0.5 w-6 bg-red-500" /> Conflict</span>
                <span className="inline-flex items-center gap-1"><span className="inline-block h-0.5 w-6 bg-blue-500" /> Dependency</span>
              </div>
            </CardContent>
          </Card>

          {conflicts.map((conflict) => (
            <motion.div
              key={conflict.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              layout
            >
              <Card className="border-l-4 border-l-amber-500 shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge variant={conflict.severity === 'high' ? 'destructive' : 'secondary'} className="uppercase tracking-widest text-[10px]">
                        {conflict.severity} Priority
                      </Badge>
                      <span className="font-mono text-xs text-muted-foreground">ID: {conflict.id}</span>
                    </div>
                    <h3 className="text-lg font-medium">{conflict.reason}</h3>
                    <p className="text-sm text-muted-foreground max-w-xl">
                      {conflict.details}
                    </p>
                    <p className="text-xs text-muted-foreground">Suggested: {conflict.suggestion}</p>
                    <div className="flex gap-2">
                      {conflict.involved.map(c => (
                        <Badge key={c} variant="outline" className="text-[10px] font-mono">{c}</Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 min-w-[180px]">
                    <Button
                      onClick={() => handleAutoResolve(conflict.id)}
                      disabled={!!resolving}
                      className="w-full"
                    >
                      {resolving === conflict.id ? (
                        <>Resolving <RefreshCw className="ml-2 h-4 w-4 animate-spin" /></>
                      ) : (
                        <>Auto-Resolve (AI) <ArrowRight className="ml-2 h-4 w-4" /></>
                      )}
                    </Button>
                    <div className="border border-border/50 rounded-md p-2">
                      <textarea
                        className="w-full text-xs bg-transparent outline-none resize-none"
                        rows={2}
                        placeholder="Manual override justification..."
                        value={overrideNotes[conflict.id] || ""}
                        onChange={(e) => setOverrideNotes(prev => ({ ...prev, [conflict.id]: e.target.value }))}
                      />
                      <Button
                        variant="outline"
                        className="w-full mt-2"
                        onClick={() => handleManualOverride(conflict.id)}
                        disabled={!overrideNotes[conflict.id]}
                      >
                        Manual Override
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}

function buildGraphAndConflicts(cases: CaseRow[], hearings: HearingRow[], caseLawyers: CaseLawyerRow[]) {
  const nodes: GraphNode[] = []
  const edges: GraphEdge[] = []
  const conflicts: Conflict[] = []

  const caseNodeIds = new Map<string, string>()
  const judgeNodeIds = new Map<string, string>()
  const lawyerNodeIds = new Map<string, string>()
  const courtroomNodeIds = new Map<string, string>()

  const addNode = (id: string, label: string, type: GraphNode["type"], x: number, y: number) => {
    nodes.push({ id, label, type, x, y })
  }

  const caseColX = 80
  const judgeColX = 360
  const lawyerColX = 360
  const roomColX = 640

  cases.forEach((c, i) => {
    const id = `case:${c.id}`
    caseNodeIds.set(c.id, id)
    addNode(id, c.case_number, "case", caseColX, 40 + i * 22)

    if (c.assigned_judge_id) {
      if (!judgeNodeIds.has(c.assigned_judge_id)) {
        const jid = `judge:${c.assigned_judge_id}`
        judgeNodeIds.set(c.assigned_judge_id, jid)
        addNode(jid, c.assigned_judge?.full_name || "Judge", "judge", judgeColX, 60 + judgeNodeIds.size * 40)
      }
      edges.push({ id: `dep:${id}:${judgeNodeIds.get(c.assigned_judge_id)}`, from: id, to: judgeNodeIds.get(c.assigned_judge_id)!, kind: "dependency" })

      const judgeTypes = (c.assigned_judge?.specialization || []).map(s => s.toLowerCase())
      if (judgeTypes.length && !judgeTypes.includes(c.case_type)) {
        conflicts.push({
          id: `cf-judge-${c.id}`,
          reason: "Judge Expertise Mismatch",
          details: `${c.assigned_judge?.full_name || "Assigned judge"} lacks specialization for ${c.case_type}.`,
          severity: "medium",
          involved: [c.case_number, c.assigned_judge?.full_name || "Judge"],
          suggestion: "Reassign to a judge with matching specialization.",
        })
        edges.push({ id: `conf:${id}:${judgeNodeIds.get(c.assigned_judge_id)}`, from: id, to: judgeNodeIds.get(c.assigned_judge_id)!, kind: "conflict" })
      }
    }
  })

  caseLawyers.forEach((cl, i) => {
    const caseNode = caseNodeIds.get(cl.case_id)
    if (!caseNode) return
    if (!lawyerNodeIds.has(cl.lawyer_id)) {
      const lid = `lawyer:${cl.lawyer_id}`
      lawyerNodeIds.set(cl.lawyer_id, lid)
      addNode(lid, cl.lawyers?.full_name || "Lawyer", "lawyer", lawyerColX, 240 + lawyerNodeIds.size * 36)
    }
    edges.push({ id: `dep:${caseNode}:${lawyerNodeIds.get(cl.lawyer_id)}`, from: caseNode, to: lawyerNodeIds.get(cl.lawyer_id)!, kind: "dependency" })
  })

  // Lawyer double-booking: overlapping hearings for same lawyer (by case)
  const hearingsByCase = new Map<string, HearingRow[]>()
  hearings.forEach(h => {
    const list = hearingsByCase.get(h.case_id) || []
    list.push(h)
    hearingsByCase.set(h.case_id, list)
  })

  const lawyerCases = new Map<string, string[]>()
  caseLawyers.forEach(cl => {
    const list = lawyerCases.get(cl.lawyer_id) || []
    list.push(cl.case_id)
    lawyerCases.set(cl.lawyer_id, list)
  })

  for (const [lawyerId, caseIds] of lawyerCases.entries()) {
    const allHearings = caseIds.flatMap(cid => hearingsByCase.get(cid) || [])
    allHearings.sort((a, b) => new Date(a.scheduled_start).getTime() - new Date(b.scheduled_start).getTime())
    for (let i = 1; i < allHearings.length; i += 1) {
      const prev = allHearings[i - 1]
      const curr = allHearings[i]
      if (new Date(prev.scheduled_end) > new Date(curr.scheduled_start)) {
        const caseA = cases.find(c => c.id === prev.case_id)
        const caseB = cases.find(c => c.id === curr.case_id)
        const lawyerName = caseLawyers.find(l => l.lawyer_id === lawyerId)?.lawyers?.full_name || "Lawyer"
        conflicts.push({
          id: `cf-lawyer-${lawyerId}-${i}`,
          reason: "Lawyer Double Booking",
          details: `${lawyerName} has overlapping hearings.`,
          severity: "high",
          involved: [caseA?.case_number || "Case A", caseB?.case_number || "Case B"],
          suggestion: "Move one hearing to a non-overlapping slot.",
        })
        const nodeA = caseNodeIds.get(prev.case_id)
        const nodeB = caseNodeIds.get(curr.case_id)
        if (nodeA && nodeB) {
          edges.push({ id: `conf:${nodeA}:${nodeB}:${i}`, from: nodeA, to: nodeB, kind: "conflict" })
        }
      }
    }
  }

  // Courtroom unavailability: overlapping hearings in same courtroom
  const hearingsByRoom = new Map<string, HearingRow[]>()
  hearings.forEach(h => {
    if (!h.courtroom) return
    const list = hearingsByRoom.get(h.courtroom) || []
    list.push(h)
    hearingsByRoom.set(h.courtroom, list)
  })

  for (const [room, list] of hearingsByRoom.entries()) {
    list.sort((a, b) => new Date(a.scheduled_start).getTime() - new Date(b.scheduled_start).getTime())
    const roomId = `room:${room}`
    if (!courtroomNodeIds.has(room)) {
      courtroomNodeIds.set(room, roomId)
      addNode(roomId, room, "courtroom", roomColX, 80 + courtroomNodeIds.size * 40)
    }
    list.forEach((h, idx) => {
      const caseNode = caseNodeIds.get(h.case_id)
      if (caseNode) edges.push({ id: `dep:${caseNode}:${roomId}:${h.id || idx}`, from: caseNode, to: roomId, kind: "dependency" })
    })
    for (let i = 1; i < list.length; i += 1) {
      const prev = list[i - 1]
      const curr = list[i]
      if (new Date(prev.scheduled_end) > new Date(curr.scheduled_start)) {
        const caseA = cases.find(c => c.id === prev.case_id)
        const caseB = cases.find(c => c.id === curr.case_id)
        conflicts.push({
          id: `cf-room-${room}-${i}`,
          reason: "Courtroom Unavailability",
          details: `${room} has overlapping hearings.`,
          severity: "medium",
          involved: [caseA?.case_number || "Case A", caseB?.case_number || "Case B"],
          suggestion: "Move one case to a different courtroom or time.",
        })
      }
    }
  }

  // Witness conflicts not modeled; surface placeholder if no hearings
  if (hearings.length === 0) {
    conflicts.push({
      id: "cf-witness-000",
      reason: "Witness Scheduling Conflicts",
      details: "Witness availability data not present. Add witness schedules to enable detection.",
      severity: "low",
      involved: ["Witness schedule"],
      suggestion: "Collect witness availability and re-run checks.",
    })
  }

  return { graphNodes: nodes, graphEdges: edges, detected: conflicts }
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v))
}
