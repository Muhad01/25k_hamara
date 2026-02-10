import { supabase } from '@/lib/supabase/client';
import { addDays, setHours, setMinutes, addMinutes, isBefore, isAfter, isWeekend, format } from 'date-fns';

export interface TimeSlot {
    start: Date;
    end: Date;
    score: number; // 0-100, higher is better
    reason: string;
    courtroom?: string;
}

// Mock Work Hours
const WORK_START = 9; // 9 AM
const WORK_END = 17; // 5 PM

export async function findOptimalSlots(caseId: string, durationMinutes = 60): Promise<TimeSlot[]> {
    // 1. Fetch Case Details (to get Judge and Court)
    const { data: caseData, error: caseError } = await supabase
        .from('cases')
        .select('*, courts(*)')
        .eq('id', caseId)
        .single();

    if (caseError) throw new Error(`Case not found: ${caseError.message}`);

    const judgeId = caseData.assigned_judge_id;
    const courtId = caseData.court_id;

    if (!judgeId) throw new Error("Case has no assigned judge. Please assign a judge first.");

    // 2. Fetch Judge's Schedule (Hearings & Constraints) for next 14 days
    const startDate = new Date();
    const endDate = addDays(startDate, 14);

    const { data: hearings } = await supabase
        .from('hearings')
        .select('scheduled_start, scheduled_end')
        .eq('judge_id', judgeId)
        .gte('scheduled_start', startDate.toISOString())
        .lte('scheduled_end', endDate.toISOString());

    const { data: constraints } = await supabase
        .from('schedule_constraints')
        .select('*')
        .eq('entity_id', judgeId);

    // 3. Algorithm: Find Gaps
    const slots: TimeSlot[] = [];
    let currentDate = addDays(startDate, 1); // Start tomorrow

    while (isBefore(currentDate, endDate)) {
        // Skip Weekends
        if (isWeekend(currentDate)) {
            currentDate = addDays(currentDate, 1);
            continue;
        }

        // Define Work Day Range
        let workStart = setMinutes(setHours(currentDate, WORK_START), 0);
        let workEnd = setMinutes(setHours(currentDate, WORK_END), 0);

        // Iterate through the day in 30-min increments
        let slotStart = workStart;

        while (isBefore(addMinutes(slotStart, durationMinutes), workEnd)) {
            const slotEnd = addMinutes(slotStart, durationMinutes);

            // Check Collision
            const isBlocked = checkCollision(slotStart, slotEnd, hearings || [], constraints || []);

            if (!isBlocked) {
                // Calculate Score (Simple: Earlier is better, Morning is better)
                let score = 100;
                score -= (differenceInDays(slotStart, startDate) * 5); // Decay by day
                if (slotStart.getHours() < 12) score += 10; // Morning bonus

                slots.push({
                    start: slotStart,
                    end: slotEnd,
                    score: Math.max(0, score),
                    reason: "Judge available",
                    courtroom: "Courtroom 4 (Auto)" // In real app, check courtroom availability too
                });
            }

            slotStart = addMinutes(slotStart, 30); // Step 30 mins
        }

        currentDate = addDays(currentDate, 1);
    }

    // Return top 5 slots
    return slots.sort((a, b) => b.score - a.score).slice(0, 5);
}

function checkCollision(start: Date, end: Date, hearings: any[], constraints: any[]) {
    // Check Hearings
    for (const h of hearings) {
        const hStart = new Date(h.scheduled_start);
        const hEnd = new Date(h.scheduled_end);

        // If overlap
        if (
            (isBefore(start, hEnd) && isAfter(end, hStart))
        ) return true;
    }

    // Check Constraints (Vacation, Medical)
    for (const c of constraints) {
        const cStart = new Date(c.start_time);
        const cEnd = new Date(c.end_time);
        if (
            (isBefore(start, cEnd) && isAfter(end, cStart))
        ) return true;
    }

    return false;
}

function differenceInDays(d1: Date, d2: Date) {
    return Math.floor((d1.getTime() - d2.getTime()) / (1000 * 3600 * 24));
}
