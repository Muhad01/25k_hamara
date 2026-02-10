"use client"

import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import { useRouter } from "next/navigation"
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, MapPin, User, Search, PlusCircle, CalendarPlus } from "lucide-react"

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

  const todayHearings = hearings.filter(h =>
    new Date(h.scheduled_start).toDateString() === new Date().toDateString()
  )

  const upcomingHearings = hearings.filter(h =>
    new Date(h.scheduled_start) > new Date()
  ).slice(0, 5)

  // Render Calendar Grid
  const renderCalendar = () => {
    const days = []
    // Empty cells for previous month padding
    for (let i = 0; i < startDayOfWeek; i++) {
      days.push(<div key={`empty-${i}`} className="h-32 border border-border/40 p-2 bg-muted/5" />)
    }

    // Days of current month
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = new Date(currentDate.getFullYear(), currentDate.getMonth(), day).toDateString()
      const dayEvents = hearings.filter(h => new Date(h.scheduled_start).toDateString() === dateStr)
      const isToday = new Date().toDateString() === dateStr

      days.push(
        <div key={day} className={`h-32 border border-border/40 p-2 relative group hover:bg-muted/10 transition-colors ${isToday ? 'bg-primary/5 ring-1 ring-primary/20' : ''}`}>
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

  return (
    <div className="space-y-8 p-8 md:p-12">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-light tracking-tight">Schedule & Calendar</h1>
          <p className="text-muted-foreground mt-1 text-sm font-mono">
            Manage hearings, availability, and court sessions.
          </p>
        </div>
        {/* Actions */}
        <div className="flex items-center gap-2">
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
                <CalendarPlus className="w-4 h-4 text-primary" /> Upcoming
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
              ) : renderCalendar()}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
