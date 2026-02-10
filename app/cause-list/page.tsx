"use client"

import { useMemo, useState } from "react"
import { motion } from "framer-motion"
import {
  CalendarCheck,
  Clock,
  Filter,
  Gavel,
  Landmark,
  MapPin,
  Scale,
  ShieldCheck,
  Sparkles,
  Users
} from "lucide-react"

import { Navbar } from "@/components/navbar"
import { CustomCursor } from "@/components/custom-cursor"
import { SmoothScroll } from "@/components/smooth-scroll"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"

const causeList = [
  {
    id: "cl-001",
    caseNumber: "CRL-2025-1197",
    title: "State v. Orion Logistics",
    jurisdiction: "Criminal",
    court: "Metro District Court",
    bench: "Bench A",
    hearingType: "Bail Review",
    scheduledDate: "February 12, 2026",
    scheduledTime: "09:30 AM",
    duration: "45 min",
    courtroom: "Room 2A",
    urgency: "Urgent",
    complexity: 7,
    publicInterest: "High",
    noticeDays: 12,
    utilization: 82,
    constraints: [
      "Judge specialization matched: criminal",
      "Witness availability confirmed",
      "Lawyer conflict check passed",
      "Minimum 7-day notice satisfied"
    ],
    rationale: [
      "Older pending custody matter prioritized",
      "Public interest score elevated to morning slot",
      "Bench A has lowest backlog for criminal hearings"
    ],
    conflicts: ["Co-defendant counsel in adjacent hearing at 11:00 AM"],
    resolution: "Reserved buffer window to avoid overlap"
  },
  {
    id: "cl-002",
    caseNumber: "CIV-2024-3365",
    title: "Harbor Trust v. Northline Housing",
    jurisdiction: "Civil",
    court: "Metro District Court",
    bench: "Bench C",
    hearingType: "Interim Injunction",
    scheduledDate: "February 12, 2026",
    scheduledTime: "10:45 AM",
    duration: "60 min",
    courtroom: "Room 3C",
    urgency: "High",
    complexity: 6,
    publicInterest: "Medium",
    noticeDays: 15,
    utilization: 74,
    constraints: [
      "Judge specialization matched: civil",
      "Courtroom availability confirmed",
      "Continuous hearing preference enabled"
    ],
    rationale: [
      "Urgency rating exceeded threshold",
      "Counsel availability aligned with morning docket",
      "Balances civil workload across benches"
    ],
    conflicts: [],
    resolution: "No conflicts detected"
  },
  {
    id: "cl-003",
    caseNumber: "FAM-2025-0821",
    title: "In re: Guardianship of Minor A",
    jurisdiction: "Family",
    court: "Family Division",
    bench: "Bench F",
    hearingType: "First Hearing",
    scheduledDate: "February 12, 2026",
    scheduledTime: "02:00 PM",
    duration: "40 min",
    courtroom: "Room 1F",
    urgency: "Regular",
    complexity: 4,
    publicInterest: "Low",
    noticeDays: 19,
    utilization: 61,
    constraints: [
      "Judge specialization matched: family",
      "Witness availability confirmed",
      "Daily court time limit respected"
    ],
    rationale: [
      "Placed after urgent matters per fairness rule",
      "Bench F has balanced workload for family cases",
      "Adjournment count below threshold"
    ],
    conflicts: [],
    resolution: "No conflicts detected"
  },
  {
    id: "cl-004",
    caseNumber: "TAX-2023-2440",
    title: "Revenue Board v. Meridian Textiles",
    jurisdiction: "Tax",
    court: "High Court (Tax Division)",
    bench: "Bench T2",
    hearingType: "Final Arguments",
    scheduledDate: "February 13, 2026",
    scheduledTime: "09:15 AM",
    duration: "90 min",
    courtroom: "Hall 4",
    urgency: "Regular",
    complexity: 8,
    publicInterest: "Medium",
    noticeDays: 22,
    utilization: 88,
    constraints: [
      "Judge specialization matched: tax",
      "Bench workload within 2x average",
      "Witness calendar verified"
    ],
    rationale: [
      "Complexity score requires senior bench",
      "Continuous hearing preference enabled",
      "Placed in early slot for extended duration"
    ],
    conflicts: ["Courtroom maintenance window starting 11:00 AM"],
    resolution: "Allocated 09:15-10:45 with buffer for overruns"
  },
  {
    id: "cl-005",
    caseNumber: "CON-2025-0412",
    title: "People for Rivers v. City Works",
    jurisdiction: "Constitutional",
    court: "High Court (Constitution Bench)",
    bench: "Bench C1",
    hearingType: "Admissibility",
    scheduledDate: "February 13, 2026",
    scheduledTime: "11:30 AM",
    duration: "50 min",
    courtroom: "Hall 1",
    urgency: "Urgent",
    complexity: 9,
    publicInterest: "Very High",
    noticeDays: 10,
    utilization: 91,
    constraints: [
      "Judge recusal check passed",
      "Public interest slot: morning",
      "Minimum 7-day notice satisfied"
    ],
    rationale: [
      "Statutory deadline approaching",
      "High public interest prioritized",
      "Bench C1 specializes in constitutional matters"
    ],
    conflicts: ["Media coverage requires additional security checkpoint"],
    resolution: "Scheduled dedicated access lane and 15-min buffer"
  },
  {
    id: "cl-006",
    caseNumber: "CIV-2022-7710",
    title: "Atlas Energy v. Delta Shipping",
    jurisdiction: "Civil",
    court: "Commercial Court",
    bench: "Bench B",
    hearingType: "Evidence Review",
    scheduledDate: "February 14, 2026",
    scheduledTime: "03:30 PM",
    duration: "60 min",
    courtroom: "Room 5B",
    urgency: "Regular",
    complexity: 5,
    publicInterest: "Low",
    noticeDays: 26,
    utilization: 69,
    constraints: [
      "Judge specialization matched: commercial",
      "Lawyer travel batching enabled",
      "Daily court time limit respected"
    ],
    rationale: [
      "Older case prioritized within civil queue",
      "Aligned with counsel travel schedule",
      "Bench B has available late slot"
    ],
    conflicts: [],
    resolution: "No conflicts detected"
  }
]

const jurisdictions = ["All", "Criminal", "Civil", "Family", "Tax", "Constitutional"]
const urgencies = ["All", "Urgent", "High", "Regular"]
const courtrooms = ["All", "Room 2A", "Room 3C", "Room 1F", "Hall 4", "Hall 1", "Room 5B"]

export default function CauseListPage() {
  const [query, setQuery] = useState("")
  const [jurisdiction, setJurisdiction] = useState("All")
  const [urgency, setUrgency] = useState("All")
  const [courtroom, setCourtroom] = useState("All")

  const filtered = useMemo(() => {
    return causeList.filter((item) => {
      const matchesQuery =
        item.caseNumber.toLowerCase().includes(query.toLowerCase()) ||
        item.title.toLowerCase().includes(query.toLowerCase())
      const matchesJurisdiction = jurisdiction === "All" || item.jurisdiction === jurisdiction
      const matchesUrgency = urgency === "All" || item.urgency === urgency
      const matchesCourtroom = courtroom === "All" || item.courtroom === courtroom
      return matchesQuery && matchesJurisdiction && matchesUrgency && matchesCourtroom
    })
  }, [query, jurisdiction, urgency, courtroom])

  const urgentCount = causeList.filter((item) => item.urgency !== "Regular").length
  const conflictCount = causeList.filter((item) => item.conflicts.length > 0).length
  const avgUtilization = Math.round(
    causeList.reduce((acc, item) => acc + item.utilization, 0) / causeList.length
  )

  return (
    <SmoothScroll>
      <CustomCursor />
      <Navbar />
      <div className="relative min-h-screen w-full overflow-hidden bg-background">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-40 right-10 h-80 w-80 rounded-full bg-accent/20 blur-[120px]" />
          <div className="absolute bottom-10 left-0 h-72 w-72 rounded-full bg-primary/20 blur-[120px]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.7),_transparent_60%)] dark:bg-[radial-gradient(circle_at_top,_rgba(24,24,24,0.8),_transparent_60%)]" />
        </div>

        <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 pb-14 pt-28">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-5"
          >
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="outline" className="gap-2 text-[10px] font-mono tracking-widest uppercase">
                <CalendarCheck className="h-3 w-3" />
                Cause List
              </Badge>
              <Badge variant="secondary" className="gap-2 text-[10px] font-mono tracking-widest uppercase">
                <ShieldCheck className="h-3 w-3" />
                Explainable Scheduling
              </Badge>
              <span className="text-xs font-mono tracking-[0.3em] text-muted-foreground">
                Published Feb 10, 2026 · 08:00
              </span>
            </div>
            <h1 className="text-4xl font-light tracking-tight md:text-5xl">
              Metro District Court Cause List
            </h1>
            <p className="max-w-2xl text-lg font-light text-muted-foreground">
              Daily docket optimized for fairness, constraint compliance, and transparent reasoning. Each listing
              includes a conflict check, constraint audit, and scheduling rationale.
            </p>
            <div className="flex flex-wrap gap-3 text-xs font-mono text-muted-foreground">
              <span className="inline-flex items-center gap-2 rounded-full border border-border/60 px-3 py-1">
                <Clock className="h-3 w-3 text-primary" />
                Hearings: Feb 12–14, 2026
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-border/60 px-3 py-1">
                <Gavel className="h-3 w-3 text-primary" />
                Minimum 7-day advance notice enforced
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-border/60 px-3 py-1">
                <Users className="h-3 w-3 text-primary" />
                Multi-party conflict checks active
              </span>
            </div>
          </motion.div>

          <div className="grid gap-4 md:grid-cols-4">
            <Card className="border-border/60 bg-card/70 backdrop-blur">
              <CardHeader>
                <CardTitle className="text-xs font-mono tracking-widest uppercase text-muted-foreground">
                  Listed Hearings
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-end justify-between">
                <span className="text-3xl font-light">{causeList.length}</span>
                <span className="text-xs font-mono text-muted-foreground">3 days</span>
              </CardContent>
            </Card>
            <Card className="border-border/60 bg-card/70 backdrop-blur">
              <CardHeader>
                <CardTitle className="text-xs font-mono tracking-widest uppercase text-muted-foreground">
                  Urgent Or High
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-end justify-between">
                <span className="text-3xl font-light">{urgentCount}</span>
                <span className="text-xs font-mono text-muted-foreground">priority</span>
              </CardContent>
            </Card>
            <Card className="border-border/60 bg-card/70 backdrop-blur">
              <CardHeader>
                <CardTitle className="text-xs font-mono tracking-widest uppercase text-muted-foreground">
                  Conflict Flags
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-end justify-between">
                <span className="text-3xl font-light">{conflictCount}</span>
                <span className="text-xs font-mono text-muted-foreground">requires buffer</span>
              </CardContent>
            </Card>
            <Card className="border-border/60 bg-card/70 backdrop-blur">
              <CardHeader>
                <CardTitle className="text-xs font-mono tracking-widest uppercase text-muted-foreground">
                  Avg Utilization
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-end justify-between">
                <span className="text-3xl font-light">{avgUtilization}%</span>
                <span className="text-xs font-mono text-muted-foreground">court time</span>
              </CardContent>
            </Card>
          </div>

          <Card className="border-border/60 bg-card/70 backdrop-blur">
            <CardHeader className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <CardTitle className="text-lg font-light">Filter The Cause List</CardTitle>
                <p className="text-xs font-mono text-muted-foreground mt-1">
                  Search by case number or title. Filters apply instantly and preserve explainability details.
                </p>
              </div>
              <Button variant="outline" className="gap-2">
                <Filter className="h-4 w-4" />
                Export PDF
              </Button>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-4">
              <Input
                placeholder="Search case number or title"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="md:col-span-2"
              />
              <Select value={jurisdiction} onValueChange={setJurisdiction}>
                <SelectTrigger>
                  <SelectValue placeholder="Jurisdiction" />
                </SelectTrigger>
                <SelectContent>
                  {jurisdictions.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={urgency} onValueChange={setUrgency}>
                <SelectTrigger>
                  <SelectValue placeholder="Urgency" />
                </SelectTrigger>
                <SelectContent>
                  {urgencies.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={courtroom} onValueChange={setCourtroom}>
                <SelectTrigger>
                  <SelectValue placeholder="Courtroom" />
                </SelectTrigger>
                <SelectContent>
                  {courtrooms.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="md:col-span-4 text-xs font-mono text-muted-foreground">
                Showing {filtered.length} of {causeList.length} hearings
              </div>
            </CardContent>
          </Card>

          <div className="space-y-6">
            {filtered.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.06 }}
              >
                <Card className="border-border/60 bg-card/70 backdrop-blur">
                  <CardHeader className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-3">
                        <CardTitle className="text-xl font-light">{item.caseNumber}</CardTitle>
                        <Badge
                          variant={item.urgency === "Regular" ? "secondary" : "default"}
                          className="uppercase text-[10px] tracking-widest"
                        >
                          {item.urgency}
                        </Badge>
                        <Badge variant="outline" className="uppercase text-[10px] tracking-widest">
                          {item.jurisdiction}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{item.title}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-muted-foreground">
                      <span className="inline-flex items-center gap-2 rounded-full border border-border/60 px-3 py-1">
                        <CalendarCheck className="h-3 w-3 text-primary" />
                        {item.scheduledDate}
                      </span>
                      <span className="inline-flex items-center gap-2 rounded-full border border-border/60 px-3 py-1">
                        <Clock className="h-3 w-3 text-primary" />
                        {item.scheduledTime}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid gap-4 md:grid-cols-4">
                      <div className="flex items-start gap-3">
                        <Landmark className="h-4 w-4 text-primary mt-1" />
                        <div>
                          <p className="text-xs font-mono text-muted-foreground">Court</p>
                          <p className="text-sm">{item.court}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Scale className="h-4 w-4 text-primary mt-1" />
                        <div>
                          <p className="text-xs font-mono text-muted-foreground">Bench</p>
                          <p className="text-sm">{item.bench}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <MapPin className="h-4 w-4 text-primary mt-1" />
                        <div>
                          <p className="text-xs font-mono text-muted-foreground">Courtroom</p>
                          <p className="text-sm">{item.courtroom}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Sparkles className="h-4 w-4 text-primary mt-1" />
                        <div>
                          <p className="text-xs font-mono text-muted-foreground">Hearing</p>
                          <p className="text-sm">
                            {item.hearingType} · {item.duration}
                          </p>
                        </div>
                      </div>
                    </div>

                    <Separator />

                    <div className="grid gap-6 md:grid-cols-2">
                      <div className="space-y-3">
                        <p className="text-xs font-mono tracking-widest text-muted-foreground uppercase">
                          Scheduling Rationale
                        </p>
                        <ul className="space-y-2 text-sm text-muted-foreground">
                          {item.rationale.map((reason) => (
                            <li key={reason} className="flex gap-2">
                              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary" />
                              <span>{reason}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="space-y-3">
                        <p className="text-xs font-mono tracking-widest text-muted-foreground uppercase">
                          Constraint Audit
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {item.constraints.map((constraint) => (
                            <Badge key={constraint} variant="secondary" className="text-[10px] uppercase tracking-widest">
                              {constraint}
                            </Badge>
                          ))}
                        </div>
                        <div className="rounded-lg border border-border/60 bg-muted/30 p-3 text-xs text-muted-foreground">
                          Notice window: {item.noticeDays} days · Complexity {item.complexity}/10 · Public interest:{" "}
                          {item.publicInterest}
                        </div>
                      </div>
                    </div>

                    <Separator />

                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <p className="text-xs font-mono tracking-widest text-muted-foreground uppercase">
                          Conflict Flags
                        </p>
                        {item.conflicts.length === 0 ? (
                          <p className="text-sm text-muted-foreground mt-2">No conflicts detected.</p>
                        ) : (
                          <ul className="space-y-2 text-sm text-muted-foreground mt-2">
                            {item.conflicts.map((conflict) => (
                              <li key={conflict} className="flex gap-2">
                                <span className="mt-1 h-1.5 w-1.5 rounded-full bg-destructive" />
                                <span>{conflict}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                      <div className="rounded-lg border border-border/60 bg-accent/10 p-4">
                        <p className="text-xs font-mono tracking-widest text-muted-foreground uppercase">
                          Resolution Guidance
                        </p>
                        <p className="text-sm text-muted-foreground mt-2">{item.resolution}</p>
                        <div className="mt-3 inline-flex items-center gap-2 text-xs font-mono text-muted-foreground">
                          <ShieldCheck className="h-3 w-3 text-primary" />
                          Explainability report available
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </SmoothScroll>
  )
}
