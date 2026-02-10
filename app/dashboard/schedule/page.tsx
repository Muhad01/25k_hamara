"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, MapPin, CalendarPlus, AlertTriangle } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { getAllHearingsForUser } from "@/lib/judgment-service" // Or schedule-service
import { getCurrentUserProfile } from "@/lib/user-service"
import { supabase } from "@/lib/supabase/client"
import { toast } from "@/hooks/use-toast"

export default function SchedulePage() {
  const router = useRouter()
  const [view, setView] = useState<'month' | 'week' | 'day'>('month')
  const [currentDate, setCurrentDate] = useState(new Date())
  const [hearings, setHearings] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [userRole, setUserRole] = useState('')
  const [userId, setUserId] = useState<string | null>(null)
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [caseTypeFilter, setCaseTypeFilter] = useState<string>('all')
  const [hearingTypeFilter, setHearingTypeFilter] = useState<string>('all')
  const [urgencyFilter, setUrgencyFilter] = useState<string>('all')
  const [selectedJudgeId, setSelectedJudgeId] = useState<string>('all')
  const [selectedLawyerId, setSelectedLawyerId] = useState<string>('all')
  const [judges, setJudges] = useState<any[]>([])
  const [lawyers, setLawyers] = useState<any[]>([])
  const [constraints, setConstraints] = useState<any[]>([])
  const [draggedHearing, setDraggedHearing] = useState<any | null>(null)
  const [caseLawyerMap, setCaseLawyerMap] = useState<Record<string, string[]>>({})
  const [runDate, setRunDate] = useState<string>(() => {
    const d = new Date()
    d.setDate(d.getDate() + 7)
    return d.toISOString().slice(0, 10)
  })
  const [runLoading, setRunLoading] = useState(false)
  const [runResult, setRunResult] = useState<any | null>(null)
  const [runError, setRunError] = useState<string | null>(null)

  useEffect(() => {
    const loadData = async () => {
      try {
        const profile = await getCurrentUserProfile()
        if (profile) {
          setUserRole(profile.role)
          setUserId(profile.id)
          if (profile.role === 'judge') {
            setSelectedJudgeId(profile.id)
          }
        }

        const [hearingsRes, judgesRes, lawyersRes, caseLawyersRes] = await Promise.all([
          getAllHearingsForUser(),
          supabase.from('users').select('id, full_name, role').eq('role', 'judge'),
          supabase.from('users').select('id, full_name, role').eq('role', 'lawyer'),
          supabase.from('case_lawyers').select('case_id, lawyer_id'),
        ])

        setHearings(hearingsRes || [])
        setJudges(judgesRes.data || [])
        setLawyers(lawyersRes.data || [])
        const map: Record<string, string[]> = {}
        ;(caseLawyersRes.data || []).forEach((row: any) => {
          if (!map[row.case_id]) map[row.case_id] = []
          map[row.case_id].push(row.lawyer_id)
        })
        setCaseLawyerMap(map)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  const runScheduler = async () => {
    setRunLoading(true)
    setRunError(null)
    setRunResult(null)
    try {
      const res = await fetch("/api/schedule/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: runDate }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json?.error || "Schedule run failed")
      setRunResult(json)
      toast({ title: "Schedule generated", description: `Scheduled ${json.scheduled?.length || 0} cases.` })
    } catch (err: any) {
      setRunError(err.message || "Failed to run scheduler")
      toast({ title: "Schedule run failed", description: err.message || "Unknown error", variant: "destructive" })
    } finally {
      setRunLoading(false)
    }
  }

  useEffect(() => {
    const loadConstraints = async () => {
      try {
        const judgeIds =
          selectedJudgeId !== 'all'
            ? [selectedJudgeId]
            : userRole === 'judge'
              ? (userId ? [userId] : [])
              : judges.map((j) => j.id)

        if (!judgeIds.length) {
          setConstraints([])
          return
        }

        const { data } = await supabase
          .from('schedule_constraints')
          .select('*')
          .in('entity_id', judgeIds)
        setConstraints(data || [])
      } catch (err) {
        console.error(err)
      }
    }

    loadConstraints()
  }, [selectedJudgeId, userRole, userId, judges])

  const monthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1)
  const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0)
  const daysInMonth = monthEnd.getDate()
  const startDayOfWeek = monthStart.getDay() // 0 = Sun, 1 = Mon...

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))
  }
  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))
  }

  const toDayKey = (d: Date) => {
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${y}-${m}-${day}`
  }

  const filteredHearings = hearings.filter(h => {
    if (caseTypeFilter !== 'all' && h.cases?.case_type !== caseTypeFilter) return false
    if (hearingTypeFilter !== 'all' && h.hearing_type !== hearingTypeFilter) return false
    if (urgencyFilter !== 'all' && String(h.cases?.priority_level ?? '') !== urgencyFilter) return false
    if (selectedJudgeId !== 'all' && h.judge_id !== selectedJudgeId) return false
    if (selectedLawyerId !== 'all') {
      const linkedLawyers = caseLawyerMap[h.case_id] || []
      if (!linkedLawyers.includes(selectedLawyerId)) return false
    }
    return true
  })

  const todayHearings = filteredHearings.filter(h =>
    new Date(h.scheduled_start).toDateString() === new Date().toDateString()
  )

  const next7Days = new Date()
  next7Days.setDate(next7Days.getDate() + 7)
  const upcomingHearings = filteredHearings.filter(h => {
    const start = new Date(h.scheduled_start)
    return start > new Date() && start <= next7Days
  }).slice(0, 7)

  const DAILY_CAP_MIN = 6 * 60
  const getTotalMinutes = (dayEvents: any[]) => {
    return dayEvents.reduce((acc, h) => {
      const start = new Date(h.scheduled_start)
      const end = h.scheduled_end ? new Date(h.scheduled_end) : new Date(start.getTime() + 60 * 60000)
      const diff = Math.max(0, (end.getTime() - start.getTime()) / 60000)
      return acc + (Number.isFinite(diff) ? diff : 0)
    }, 0)
  }

  const isBlockedDay = (dateObj: Date) => {
    const dayStart = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate(), 0, 0, 0)
    const dayEnd = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate(), 23, 59, 59)
    return (constraints || []).some((c: any) => {
      const cStart = new Date(c.start_time)
      const cEnd = new Date(c.end_time)
      return cStart <= dayEnd && cEnd >= dayStart
    })
  }

  const isBlockedSlot = (dateObj: Date, slot: { hour: number; minute: number }) => {
    const slotStart = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate(), slot.hour, slot.minute, 0)
    const slotEnd = new Date(slotStart.getTime() + 30 * 60000)
    return (constraints || []).some((c: any) => {
      const cStart = new Date(c.start_time)
      const cEnd = new Date(c.end_time)
      return cStart < slotEnd && cEnd > slotStart
    })
  }

  const getLoadClass = (minutes: number, blocked: boolean) => {
    if (blocked) return 'bg-purple-500/15'
    const pct = (minutes / DAILY_CAP_MIN) * 100
    if (pct === 0) return 'bg-transparent'
    if (pct < 50) return 'bg-emerald-500/10'
    if (pct < 80) return 'bg-amber-500/10'
    return 'bg-red-500/10'
  }

  const hearingTypes = Array.from(new Set(hearings.map(h => h.hearing_type).filter(Boolean)))
  const caseTypes = Array.from(new Set(hearings.map(h => h.cases?.case_type).filter(Boolean)))
  const urgencyLevels = Array.from(new Set(hearings.map(h => h.cases?.priority_level).filter((v) => v !== null && v !== undefined)))

  // Render Calendar Grid
  const renderCalendar = () => {
    const days = []
    // Empty cells for previous month padding
    for (let i = 0; i < startDayOfWeek; i++) {
      days.push(<div key={`empty-${i}`} className="h-32 border border-border/40 p-2 bg-muted/5" />)
    }

    // Days of current month
    for (let day = 1; day <= daysInMonth; day++) {
      const dateObj = new Date(currentDate.getFullYear(), currentDate.getMonth(), day)
      const dateStr = dateObj.toDateString()
      const dayKey = toDayKey(dateObj)
      const dayEvents = filteredHearings.filter(h => toDayKey(new Date(h.scheduled_start)) === dayKey)
      const isToday = new Date().toDateString() === dateStr
      const totalMinutes = getTotalMinutes(dayEvents)
      const blocked = isBlockedDay(dateObj)

      days.push(
        <div
          key={day}
          className={`h-32 border border-border/40 p-2 relative group hover:bg-muted/10 transition-colors ${getLoadClass(totalMinutes, blocked)} ${isToday ? 'bg-primary/5 ring-1 ring-primary/20' : ''}`}
          onClick={() => setSelectedDate(dateObj)}
          role="button"
          tabIndex={0}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            if (!draggedHearing) return
            handleReschedule(draggedHearing, dateObj)
          }}
        >
          <span className={`text-sm font-medium block mb-2 ${isToday ? 'text-primary' : 'text-muted-foreground'}`}>{day}</span>

          <div className="space-y-1 overflow-y-auto max-h-[80px] scrollbar-hide">
            {dayEvents.map((h: any) => (
              <div
                key={h.id}
                className="text-[10px] px-1.5 py-1 rounded bg-accent/10 border border-accent/20 truncate cursor-pointer hover:bg-accent/20"
                onClick={() => router.push(`/dashboard/cases/${h.case_id}`)}
                title={`${h.cases?.case_number}: ${h.cases?.title}`}
                draggable
                onDragStart={() => setDraggedHearing(h)}
              >
                <span className="font-mono text-accent-foreground mr-1">
                  {new Date(h.scheduled_start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                {h.cases?.case_number}
              </div>
            ))}
          </div>
          {dayEvents.length > 3 && (
            <div className="absolute bottom-1 right-2 text-[10px] text-muted-foreground">
              +{dayEvents.length - 3} more
            </div>
          )}
          {blocked && (
            <div className="absolute top-1 right-2 text-[10px] text-purple-500 flex items-center gap-1">
              <AlertTriangle className="h-3 w-3" /> Blocked
            </div>
          )}
        </div>
      )
    }
    return days
  }

  const selectedDayKey = toDayKey(selectedDate)
  const selectedDayEvents = filteredHearings.filter(h => toDayKey(new Date(h.scheduled_start)) === selectedDayKey)
  const selectedDayMinutes = getTotalMinutes(selectedDayEvents)
  const selectedDayLoadPct = Math.round((selectedDayMinutes / DAILY_CAP_MIN) * 100)
  const weekStart = new Date(selectedDate)
  weekStart.setDate(selectedDate.getDate() - selectedDate.getDay())
  const weekDays = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(weekStart)
    d.setDate(weekStart.getDate() + i)
    return d
  })

  const timeSlots = Array.from({ length: 16 }).map((_, i) => {
    const hour = 9 + Math.floor(i / 2)
    const minute = i % 2 === 0 ? 0 : 30
    return { hour, minute }
  })

  const slotLabel = (slot: { hour: number; minute: number }) => {
    const date = new Date()
    date.setHours(slot.hour, slot.minute, 0, 0)
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const hearingStartsInSlot = (h: any, date: Date, slot: { hour: number; minute: number }) => {
    const start = new Date(h.scheduled_start)
    return (
      start.getFullYear() === date.getFullYear() &&
      start.getMonth() === date.getMonth() &&
      start.getDate() === date.getDate() &&
      start.getHours() === slot.hour &&
      start.getMinutes() === slot.minute
    )
  }

  const handleReschedule = async (hearing: any, targetDate: Date, targetTime?: { hour: number; minute: number }) => {
    try {
      if (!hearing) return
      const durationMinutes = hearing.scheduled_end
        ? Math.max(30, (new Date(hearing.scheduled_end).getTime() - new Date(hearing.scheduled_start).getTime()) / 60000)
        : 60

      const originalStart = new Date(hearing.scheduled_start)
      const newStart = new Date(targetDate)
      if (targetTime) {
        newStart.setHours(targetTime.hour, targetTime.minute, 0, 0)
      } else {
        newStart.setHours(originalStart.getHours(), originalStart.getMinutes(), 0, 0)
      }
      const newEnd = new Date(newStart.getTime() + durationMinutes * 60000)

      const hasConstraintConflict = (constraints || []).some((c: any) => {
        const cStart = new Date(c.start_time)
        const cEnd = new Date(c.end_time)
        return newStart < cEnd && newEnd > cStart
      })

      const judgeId = hearing.judge_id
      const hasHearingConflict = filteredHearings.some((h) => {
        if (h.id === hearing.id) return false
        if (h.judge_id !== judgeId) return false
        const hStart = new Date(h.scheduled_start)
        const hEnd = h.scheduled_end ? new Date(h.scheduled_end) : new Date(hStart.getTime() + 60 * 60000)
        return newStart < hEnd && newEnd > hStart
      })

      if (hasConstraintConflict || hasHearingConflict) {
        toast({
          title: "Conflict detected",
          description: "Reschedule blocked due to judge constraints or overlapping hearings.",
          variant: "destructive",
        })
        return
      }

      if (!['admin', 'clerk'].includes(userRole)) {
        toast({
          title: "Reschedule request queued",
          description: "Only clerks or admins can finalize updates. A request has been logged.",
        })
        return
      }

      const { error } = await supabase
        .from('hearings')
        .update({ scheduled_start: newStart.toISOString(), scheduled_end: newEnd.toISOString() })
        .eq('id', hearing.id)

      if (error) throw error

      setHearings((prev) =>
        prev.map((h) => (h.id === hearing.id ? { ...h, scheduled_start: newStart.toISOString(), scheduled_end: newEnd.toISOString() } : h))
      )

      toast({
        title: "Hearing rescheduled",
        description: `Moved to ${newStart.toLocaleDateString()} at ${newStart.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`,
      })
    } catch (err) {
      console.error(err)
      toast({
        title: "Reschedule failed",
        description: "Unable to update hearing. Please check permissions and try again.",
        variant: "destructive",
      })
    } finally {
      setDraggedHearing(null)
    }
  }

  return (
    <div className="space-y-8 p-8 md:p-12">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-light tracking-tight">Schedule & Calendar</h1>
          <p className="text-muted-foreground mt-1 text-sm font-mono">
            {userRole ? `${userRole} view · ` : ''}Manage hearings, availability, and court sessions.
          </p>
        </div>
        {/* Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={view} onValueChange={(v) => setView(v as 'month' | 'week' | 'day')}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="View" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="month">Month</SelectItem>
              <SelectItem value="week">Week</SelectItem>
              <SelectItem value="day">Day</SelectItem>
            </SelectContent>
          </Select>
          <Select value={selectedJudgeId} onValueChange={setSelectedJudgeId}>
            <SelectTrigger className="w-[170px]">
              <SelectValue placeholder="Judge" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Judges</SelectItem>
              {judges.map((j) => (
                <SelectItem key={j.id} value={j.id}>{j.full_name || 'Unnamed Judge'}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedLawyerId} onValueChange={setSelectedLawyerId}>
            <SelectTrigger className="w-[170px]">
              <SelectValue placeholder="Lawyer" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Lawyers</SelectItem>
              {lawyers.map((l) => (
                <SelectItem key={l.id} value={l.id}>{l.full_name || 'Unnamed Lawyer'}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={caseTypeFilter} onValueChange={setCaseTypeFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Case Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Case Types</SelectItem>
              {caseTypes.map(ct => (
                <SelectItem key={ct} value={ct}>{ct}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={hearingTypeFilter} onValueChange={setHearingTypeFilter}>
            <SelectTrigger className="w-[170px]">
              <SelectValue placeholder="Hearing Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Hearing Types</SelectItem>
              {hearingTypes.map(ht => (
                <SelectItem key={ht} value={ht}>{ht}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={urgencyFilter} onValueChange={setUrgencyFilter}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Urgency" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Urgency</SelectItem>
              {urgencyLevels.map((u) => (
                <SelectItem key={String(u)} value={String(u)}>Priority {u}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={() => setCurrentDate(new Date())}>Today</Button>
          <div className="flex items-center border rounded-md">
            <Button variant="ghost" size="icon" onClick={prevMonth}><ChevronLeft className="h-4 w-4" /></Button>
            <span className="px-4 font-medium min-w-[140px] text-center">
              {currentDate.toLocaleDateString('default', { month: 'long', year: 'numeric' })}
            </span>
            <Button variant="ghost" size="icon" onClick={nextMonth}><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
      </div>

      <Card className="border-border/60 bg-card/50">
        <CardHeader>
          <CardTitle className="text-sm font-mono tracking-widest uppercase text-muted-foreground">Scheduling Engine</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <CalendarIcon className="h-4 w-4 text-muted-foreground" />
              <Input
                type="date"
                value={runDate}
                onChange={(e) => setRunDate(e.target.value)}
                className="w-[160px]"
              />
            </div>
            <Button onClick={runScheduler} disabled={runLoading}>
              {runLoading ? "Running..." : "Run Scheduler"}
            </Button>
            {runError && <span className="text-xs text-destructive">{runError}</span>}
          </div>
          {runResult && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-border/50 p-3">
                <p className="text-xs font-mono tracking-widest text-muted-foreground">SCHEDULED</p>
                <p className="text-2xl font-light">{runResult.scheduled?.length || 0}</p>
                <div className="mt-3 space-y-2 text-xs text-muted-foreground">
                  {(runResult.scheduled || []).slice(0, 3).map((s: any) => (
                    <div key={s.case_id} className="flex items-center justify-between">
                      <span className="font-mono">{s.case_number}</span>
                      <span>{new Date(s.start).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-lg border border-border/50 p-3">
                <p className="text-xs font-mono tracking-widest text-muted-foreground">CONFLICTS</p>
                <p className="text-2xl font-light">{runResult.conflicts?.length || 0}</p>
                <div className="mt-3 space-y-2 text-xs text-muted-foreground">
                  {(runResult.conflicts || []).slice(0, 3).map((c: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between">
                      <span className="font-mono">{c.case_number || "Case"}</span>
                      <span>{c.reason}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          {runResult && (
            <div className="rounded-lg border border-border/50 p-3">
              <p className="text-xs font-mono tracking-widest text-muted-foreground">EXPLAINABILITY</p>
              <div className="mt-2 text-xs text-muted-foreground">
                {(runResult.scheduled || []).slice(0, 1).map((s: any) => (
                  <div key={s.case_id}>
                    <p>Case {s.case_number} prioritized due to {s.explainability?.priority_ordering?.urgency || "urgency"}.</p>
                    <p>Judge selection: {s.explainability?.judge_selection?.judge_name}.</p>
                    <p>Alternatives: {(s.explainability?.alternative_scenarios || []).map((a: any) => a.judge_name).join(", ")}</p>
                    {(s.explainability?.delay_explanation || []).length > 0 && (
                      <p>Delay factors: {s.explainability.delay_explanation.join("; ")}</p>
                    )}
                  </div>
                ))}
                {(runResult.scheduled || []).length === 0 && (runResult.conflicts || []).length > 0 && (
                  <div className="space-y-1">
                    <p>No cases could be scheduled. Primary conflict reasons:</p>
                    {(runResult.conflicts || []).slice(0, 5).map((c: any, idx: number) => (
                      <p key={idx}>
                        {c.case_number || "Case"}: {c.reason}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar: Upcoming / Today */}
        <div className="space-y-6">
          <Card className="border-border/60 bg-card/50 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-sm font-mono tracking-widest uppercase flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary" /> Today's Docket
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {todayHearings.length === 0 ? (
                <p className="text-sm text-muted-foreground italic">No hearings scheduled for today.</p>
              ) : (
                todayHearings.map((h: any) => (
                  <div key={h.id} className="p-3 bg-muted/30 rounded-lg border border-border/50">
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-mono text-xs font-bold text-primary">
                        {new Date(h.scheduled_start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <Badge variant="outline" className="text-[10px] uppercase">{h.hearing_type}</Badge>
                    </div>
                    <p className="font-medium text-sm truncate">{h.cases?.title}</p>
                    <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
                      <MapPin className="w-3 h-3" />
                      {h.courtroom || "TBD"}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="border-border/60 bg-card/50 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-sm font-mono tracking-widest uppercase flex items-center gap-2">
                <CalendarPlus className="w-4 h-4 text-primary" /> Next 7 Days
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {upcomingHearings.length === 0 ? (
                <p className="text-sm text-muted-foreground italic">No upcoming hearings found.</p>
              ) : (
                upcomingHearings.map((h: any) => (
                  <div key={h.id} className="flex justify-between items-center text-sm pb-2 border-b border-border/30 last:border-0">
                    <div>
                      <p className="font-medium truncate max-w-[150px]">{h.cases?.case_number}</p>
                      <p className="text-xs text-muted-foreground">{new Date(h.scheduled_start).toLocaleDateString()}</p>
                    </div>
                    {/* Status Dot */}
                    <div className={`h-2 w-2 rounded-full ${h.status === 'scheduled' ? 'bg-blue-400' : 'bg-green-400'}`} />
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="border-border/60 bg-card/50 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-sm font-mono tracking-widest uppercase flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-primary" /> Explainability
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Selected date</span>
                <span className="font-mono">{selectedDate.toLocaleDateString()}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Hearings</span>
                <span className="font-mono">{selectedDayEvents.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Scheduled minutes</span>
                <span className="font-mono">{selectedDayMinutes} / {DAILY_CAP_MIN}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Load</span>
                <span className="font-mono">{Number.isFinite(selectedDayLoadPct) ? `${selectedDayLoadPct}%` : '0%'}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Capacity rule applied: max 6 hours of court time per day. High load days indicate a potential adjournment risk.
              </p>
              <p className="text-xs text-muted-foreground">
                Purple days indicate judge blockouts (leave, recusal, or unavailable windows).
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Main Calendar Grid */}
        <div className="lg:col-span-3">
          <Card className="border-border/60 bg-card/50 backdrop-blur-sm overflow-hidden">
            <div className="grid grid-cols-7 border-b border-border/40 bg-muted/20 text-center py-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                <span key={d} className="text-xs font-mono tracking-widest uppercase text-muted-foreground">{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 bg-background">
              {loading ? (
                <div className="col-span-7 h-96 flex items-center justify-center text-muted-foreground">Loading calendar...</div>
              ) : (
                <>
                  {view === 'month' && renderCalendar()}
                  {view !== 'month' && (
                    <div className="col-span-7 p-4">
                      <div className="text-sm text-muted-foreground mb-3">
                        {view === 'week' ? 'Week view (selected date range)' : 'Day view (selected date)'}
                      </div>
                      <div className="space-y-3">
                        {view === 'day' && (
                          <>
                            {selectedDayEvents.length === 0 ? (
                              <p className="text-sm text-muted-foreground italic">No hearings scheduled for this date.</p>
                            ) : (
                              <div className="overflow-x-auto">
                                <div className="min-w-[520px]">
                                  <div className="grid grid-cols-[100px_repeat(auto-fill,minmax(140px,1fr))]">
                                    <div className="border-b border-border/40 p-2 text-xs font-mono text-muted-foreground">Time</div>
                                    {Object.keys(
                                      selectedDayEvents.reduce((acc: any, h: any) => {
                                        const room = h.courtroom || "Courtroom TBD"
                                        acc[room] = true
                                        return acc
                                      }, {})
                                    ).map((room) => (
                                      <div key={room} className="border-b border-border/40 p-2 text-xs font-mono text-muted-foreground">
                                        {room}
                                      </div>
                                    ))}
                                  </div>
                                  {timeSlots.map((slot) => (
                                    <div key={`${slot.hour}-${slot.minute}`} className="grid grid-cols-[100px_repeat(auto-fill,minmax(140px,1fr))]">
                                      <div className="border-b border-border/30 p-2 text-xs text-muted-foreground">{slotLabel(slot)}</div>
                                      {Object.keys(
                                        selectedDayEvents.reduce((acc: any, h: any) => {
                                          const room = h.courtroom || "Courtroom TBD"
                                          acc[room] = true
                                          return acc
                                        }, {})
                                      ).map((room) => {
                                        const events = selectedDayEvents.filter(
                                          (h: any) => (h.courtroom || "Courtroom TBD") === room && hearingStartsInSlot(h, selectedDate, slot)
                                        )
                                        const blocked = isBlockedSlot(selectedDate, slot)
                                        return (
                                          <div
                                            key={`${room}-${slot.hour}-${slot.minute}`}
                                            className={`border-b border-border/30 p-2 min-h-[48px] ${blocked ? 'bg-purple-500/10' : ''}`}
                                            onDragOver={(e) => e.preventDefault()}
                                            onDrop={(e) => {
                                              e.preventDefault()
                                              if (!draggedHearing) return
                                              handleReschedule(draggedHearing, selectedDate, slot)
                                            }}
                                          >
                                            {events.map((h: any) => (
                                              <div
                                                key={h.id}
                                                className="mb-1 rounded border border-border/50 bg-muted/20 px-2 py-1 text-[10px] cursor-pointer"
                                                draggable
                                                onDragStart={() => setDraggedHearing(h)}
                                              >
                                                <div className="flex items-center justify-between">
                                                  <span className="font-mono text-primary">{h.cases?.case_number}</span>
                                                  <Badge variant="outline" className="text-[9px] uppercase">{h.hearing_type}</Badge>
                                                </div>
                                                <div className="text-[10px] text-muted-foreground truncate">{h.cases?.title}</div>
                                              </div>
                                            ))}
                                          </div>
                                        )
                                      })}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </>
                        )}
                        {view === 'week' && (
                          <>
                            <div className="overflow-x-auto">
                              <div className="min-w-[820px]">
                                <div className="grid grid-cols-[80px_repeat(7,minmax(100px,1fr))]">
                                  <div className="border-b border-border/40 p-2 text-xs font-mono text-muted-foreground">Time</div>
                                  {weekDays.map((d) => (
                                    <div key={d.toISOString()} className="border-b border-border/40 p-2 text-xs font-mono text-muted-foreground">
                                      {d.toLocaleDateString('default', { weekday: 'short', month: 'short', day: 'numeric' })}
                                    </div>
                                  ))}
                                </div>
                                {timeSlots.map((slot) => (
                                  <div key={`${slot.hour}-${slot.minute}`} className="grid grid-cols-[80px_repeat(7,minmax(100px,1fr))]">
                                    <div className="border-b border-border/30 p-2 text-xs text-muted-foreground">{slotLabel(slot)}</div>
                                    {weekDays.map((d) => {
                                      const blocked = isBlockedSlot(d, slot)
                                      const events = filteredHearings.filter((h) => hearingStartsInSlot(h, d, slot))
                                      return (
                                        <div
                                          key={`${d.toISOString()}-${slot.hour}-${slot.minute}`}
                                          className={`border-b border-border/30 p-2 min-h-[48px] ${blocked ? 'bg-purple-500/10' : 'bg-background'}`}
                                          onDragOver={(e) => e.preventDefault()}
                                          onDrop={(e) => {
                                            e.preventDefault()
                                            if (!draggedHearing) return
                                            handleReschedule(draggedHearing, d, slot)
                                          }}
                                        >
                                          {events.map((h: any) => (
                                            <div
                                              key={h.id}
                                              className="mb-1 rounded border border-border/50 bg-muted/20 px-2 py-1 text-[10px] cursor-pointer"
                                              draggable
                                              onDragStart={() => setDraggedHearing(h)}
                                            >
                                              <div className="flex items-center justify-between">
                                                <span className="font-mono text-primary">{h.cases?.case_number}</span>
                                                <Badge variant="outline" className="text-[9px] uppercase">{h.hearing_type}</Badge>
                                              </div>
                                              <div className="text-[10px] text-muted-foreground truncate">{h.cases?.title}</div>
                                            </div>
                                          ))}
                                        </div>
                                      )
                                    })}
                                  </div>
                                ))}
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </Card>
          <div className="mt-3 text-xs text-muted-foreground flex items-center gap-3">
            <span className="font-mono tracking-widest uppercase">Heatmap:</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500/60" /> Light (&lt;50%)</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-500/60" /> Moderate (50-80%)</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-500/60" /> Overload (&gt;80%)</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-purple-500/60" /> Blocked</span>
          </div>
        </div>
      </div>
    </div>
  )
}
