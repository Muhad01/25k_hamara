"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, MapPin, CalendarPlus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { getAllHearingsForUser } from "@/lib/judgment-service" // Or schedule-service
import { getCurrentUserProfile } from "@/lib/user-service"

export default function SchedulePage() {
  const router = useRouter()
  const [view, setView] = useState<'month' | 'week' | 'day'>('month')
  const [currentDate, setCurrentDate] = useState(new Date())
  const [hearings, setHearings] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [userRole, setUserRole] = useState('')
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [caseTypeFilter, setCaseTypeFilter] = useState<string>('all')
  const [hearingTypeFilter, setHearingTypeFilter] = useState<string>('all')

  useEffect(() => {
    const loadData = async () => {
      try {
        const profile = await getCurrentUserProfile()
        if (profile) setUserRole(profile.role)

        // For demo, fetch ALL hearings (filtered by RLS anyway)
        // In production, fetch by date range
        const data = await getAllHearingsForUser()
        setHearings(data || [])
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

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

  const getLoadClass = (minutes: number) => {
    const pct = (minutes / DAILY_CAP_MIN) * 100
    if (pct === 0) return 'bg-transparent'
    if (pct < 50) return 'bg-emerald-500/10'
    if (pct < 80) return 'bg-amber-500/10'
    return 'bg-red-500/10'
  }

  const hearingTypes = Array.from(new Set(hearings.map(h => h.hearing_type).filter(Boolean)))
  const caseTypes = Array.from(new Set(hearings.map(h => h.cases?.case_type).filter(Boolean)))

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

      days.push(
        <div
          key={day}
          className={`h-32 border border-border/40 p-2 relative group hover:bg-muted/10 transition-colors ${getLoadClass(totalMinutes)} ${isToday ? 'bg-primary/5 ring-1 ring-primary/20' : ''}`}
          onClick={() => setSelectedDate(dateObj)}
          role="button"
          tabIndex={0}
        >
          <span className={`text-sm font-medium block mb-2 ${isToday ? 'text-primary' : 'text-muted-foreground'}`}>{day}</span>

          <div className="space-y-1 overflow-y-auto max-h-[80px] scrollbar-hide">
            {dayEvents.map((h: any) => (
              <div
                key={h.id}
                className="text-[10px] px-1.5 py-1 rounded bg-accent/10 border border-accent/20 truncate cursor-pointer hover:bg-accent/20"
                onClick={() => router.push(`/dashboard/cases/${h.case_id}`)}
                title={`${h.cases?.case_number}: ${h.cases?.title}`}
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
                              selectedDayEvents.map((h: any) => (
                                <div key={h.id} className="p-3 rounded-lg border border-border/50 bg-muted/20">
                                  <div className="flex items-center justify-between">
                                    <div className="font-mono text-xs text-primary">
                                      {new Date(h.scheduled_start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                      {h.scheduled_end ? ` - ${new Date(h.scheduled_end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
                                    </div>
                                    <Badge variant="outline" className="text-[10px] uppercase">{h.hearing_type}</Badge>
                                  </div>
                                  <p className="font-medium text-sm mt-1">{h.cases?.case_number} · {h.cases?.title}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {h.cases?.case_type ? `${h.cases?.case_type} · ` : ''}{h.courtroom || 'Courtroom TBD'}
                                  </p>
                                </div>
                              ))
                            )}
                          </>
                        )}
                        {view === 'week' && (
                          <>
                            {weekDays.map((d) => {
                              const dayKey = toDayKey(d)
                              const dayEvents = filteredHearings.filter(h => toDayKey(new Date(h.scheduled_start)) === dayKey)
                              return (
                                <div key={dayKey} className="p-3 rounded-lg border border-border/50 bg-muted/10">
                                  <div className="flex items-center justify-between mb-2">
                                    <span className="font-mono text-xs text-muted-foreground">
                                      {d.toLocaleDateString('default', { weekday: 'short', month: 'short', day: 'numeric' })}
                                    </span>
                                    <span className="text-xs text-muted-foreground">{dayEvents.length} hearings</span>
                                  </div>
                                  {dayEvents.length === 0 ? (
                                    <p className="text-xs text-muted-foreground italic">No hearings scheduled.</p>
                                  ) : (
                                    <div className="space-y-2">
                                      {dayEvents.map((h: any) => (
                                        <div key={h.id} className="p-2 rounded border border-border/50 bg-background">
                                          <div className="flex items-center justify-between">
                                            <div className="font-mono text-xs text-primary">
                                              {new Date(h.scheduled_start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </div>
                                            <Badge variant="outline" className="text-[10px] uppercase">{h.hearing_type}</Badge>
                                          </div>
                                          <p className="text-sm mt-1">{h.cases?.case_number} · {h.cases?.title}</p>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )
                            })}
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
          </div>
        </div>
      </div>
    </div>
  )
}
