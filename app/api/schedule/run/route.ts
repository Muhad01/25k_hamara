import { NextRequest } from "next/server"
import { supabase } from "@/lib/supabase/client"
import { rankJudges } from "@/lib/judge-matching"

const WORKDAY_START_HOUR = 9
const WORKDAY_END_HOUR = 15
const MIN_ADVANCE_DAYS = 7

function toDateOnly(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

function addDays(d: Date, days: number) {
  const nd = new Date(d)
  nd.setDate(nd.getDate() + days)
  return nd
}

function minutesBetween(a: Date, b: Date) {
  return Math.max(0, Math.round((b.getTime() - a.getTime()) / 60000))
}

function buildSlots(date: Date) {
  const slots: Date[] = []
  const start = new Date(date)
  start.setHours(WORKDAY_START_HOUR, 0, 0, 0)
  const end = new Date(date)
  end.setHours(WORKDAY_END_HOUR, 0, 0, 0)
  let cur = start
  while (cur < end) {
    slots.push(new Date(cur))
    cur = new Date(cur.getTime() + 30 * 60000)
  }
  return slots
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const targetDate = body?.date ? new Date(body.date) : addDays(new Date(), MIN_ADVANCE_DAYS)

  const scheduleDate = toDateOnly(targetDate)
  const minAllowed = addDays(toDateOnly(new Date()), MIN_ADVANCE_DAYS)
  if (scheduleDate < minAllowed) {
    return Response.json({ error: "Schedule date must be at least 7 days in advance" }, { status: 400 })
  }

  const { data: cases, error: casesErr } = await supabase
    .from("cases")
    .select(`
      id,
      case_number,
      case_type,
      complexity_score,
      urgency,
      public_interest_score,
      required_hearing_minutes,
      filing_date,
      court_id,
      assigned_judge_id
    `)
    .eq("status", "open")
    .limit(200)
  if (casesErr) return Response.json({ error: casesErr.message }, { status: 500 })

  const { data: judges, error: judgesErr } = await supabase
    .from("users")
    .select(`
      id,
      full_name,
      specialization,
      assigned_court_id,
      judge_metrics (
        disposal_rate,
        experience_years,
        current_workload,
        avg_complexity_handled,
        performance_score
      )
    `)
    .eq("role", "judge")
  if (judgesErr) return Response.json({ error: judgesErr.message }, { status: 500 })

  const { data: recusalRows } = await supabase
    .from("judge_recusals")
    .select("judge_id, case_id")

  const { data: leaveRows } = await supabase
    .from("judge_leave")
    .select("judge_id, start_time, end_time")

  const { data: caseLawyers } = await supabase
    .from("case_lawyers")
    .select("case_id, lawyer_id")

  const { data: lawyerUnavailable } = await supabase
    .from("lawyer_unavailability")
    .select("lawyer_id, start_time, end_time")

  const { data: hearings } = await supabase
    .from("hearings")
    .select("case_id, judge_id, courtroom, scheduled_start, scheduled_end")

  const courtrooms = Array.from(new Set((hearings || []).map(h => h.courtroom).filter(Boolean)))
  const rooms = courtrooms.length ? courtrooms : ["Courtroom A", "Courtroom B", "Courtroom C"]

  const recusalSet = new Set((recusalRows || []).map(r => `${r.judge_id}:${r.case_id}`))

  const slots = buildSlots(scheduleDate)
  const judgeMinutes: Record<string, number> = {}
  const roomUsage: Record<string, Date[]> = {}
  rooms.forEach(r => (roomUsage[r] = []))

  const casesSorted = (cases || []).slice().sort((a: any, b: any) => {
    const urgencyOrder = { habeas: 4, bail: 3, injunction: 2, regular: 1 }
    const ua = urgencyOrder[a.urgency as keyof typeof urgencyOrder] || 1
    const ub = urgencyOrder[b.urgency as keyof typeof urgencyOrder] || 1
    if (ua !== ub) return ub - ua
    if (a.public_interest_score !== b.public_interest_score) return (b.public_interest_score || 0) - (a.public_interest_score || 0)
    return new Date(a.filing_date).getTime() - new Date(b.filing_date).getTime()
  })

  const scheduled: any[] = []
  const conflicts: any[] = []

  for (const c of casesSorted) {
    const ranked = rankJudges({
      id: c.id,
      case_type: c.case_type,
      complexity_score: c.complexity_score || 5,
      court_id: c.court_id,
    }, judges || [])

    let assignedJudge: any = null
    for (const r of ranked) {
      if (recusalSet.has(`${r.judge_id}:${c.id}`)) continue
      const leave = (leaveRows || []).find(l => l.judge_id === r.judge_id && new Date(l.start_time) <= scheduleDate && new Date(l.end_time) >= scheduleDate)
      if (leave) continue
      assignedJudge = r
      break
    }

    if (!assignedJudge) {
      conflicts.push({
        case_id: c.id,
        case_number: c.case_number,
        reason: "No eligible judge (recusal/leave/expertise)",
      })
      continue
    }

    const minutesNeeded = Number(c.required_hearing_minutes || 60)
    const judgeUsed = judgeMinutes[assignedJudge.judge_id] || 0
    if (judgeUsed + minutesNeeded > (WORKDAY_END_HOUR - WORKDAY_START_HOUR) * 60) {
      conflicts.push({
        case_id: c.id,
        case_number: c.case_number,
        reason: "Judge max 6 hours per day exceeded",
      })
      continue
    }

    let scheduledSlot: Date | null = null
    let roomPicked: string | null = null

    for (const room of rooms) {
      for (const slot of slots) {
        const end = new Date(slot.getTime() + minutesNeeded * 60000)
        if (end.getHours() > WORKDAY_END_HOUR) continue

        const overlaps = (hearings || []).some(h => h.courtroom === room &&
          new Date(h.scheduled_start) < end && new Date(h.scheduled_end) > slot)
        if (overlaps) continue

        const lawyerIds = (caseLawyers || []).filter(l => l.case_id === c.id).map(l => l.lawyer_id)
        const lawyerConflict = (lawyerUnavailable || []).some(u => lawyerIds.includes(u.lawyer_id) &&
          new Date(u.start_time) < end && new Date(u.end_time) > slot)
        if (lawyerConflict) continue

        scheduledSlot = slot
        roomPicked = room
        break
      }
      if (scheduledSlot) break
    }

    if (!scheduledSlot || !roomPicked) {
      conflicts.push({
        case_id: c.id,
        case_number: c.case_number,
        reason: "No available courtroom/slot or lawyer conflict",
      })
      continue
    }

    judgeMinutes[assignedJudge.judge_id] = judgeUsed + minutesNeeded
    const delayExplanation = [] as string[]
    if (c.urgency === "regular") delayExplanation.push("Urgent cases prioritized ahead")
    if (assignedJudge.factors?.workload_penalty > 0.7) delayExplanation.push("Judge workload constrained")

    scheduled.push({
      case_id: c.id,
      case_number: c.case_number,
      judge_id: assignedJudge.judge_id,
      judge_name: assignedJudge.judge_name,
      courtroom: roomPicked,
      start: scheduledSlot,
      end: new Date(scheduledSlot.getTime() + minutesNeeded * 60000),
      explainability: {
        priority_ordering: {
          urgency: c.urgency,
          public_interest_score: c.public_interest_score || 0,
          filing_date: c.filing_date,
        },
        judge_selection: assignedJudge,
        delay_explanation: delayExplanation,
        alternative_scenarios: ranked.slice(1, 4),
      },
    })
  }

  return Response.json({
    date: scheduleDate,
    scheduled,
    conflicts,
    triggers: [
      "new urgent case filed",
      "case withdrawn/settled",
      "judge illness/leave",
      "lawyer adjournment request",
      "witness unavailability",
      "courtroom unavailable",
    ],
  })
}
