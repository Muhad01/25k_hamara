import { CalendarDays, CheckCircle2, AlertTriangle } from "lucide-react"

export default function SchedulePage() {
  return (
    <div className="min-h-screen bg-background px-6 py-10 md:px-12">
      <div className="max-w-5xl">
        <p className="font-mono text-xs tracking-[0.3em] text-muted-foreground">SCHEDULING</p>
        <h1 className="mt-3 font-sans text-3xl md:text-4xl font-light">Constraint-Based Scheduling</h1>
        <p className="mt-2 font-mono text-sm text-muted-foreground">
          Generate hearing calendars that respect hard constraints and document explainable tradeoffs.
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-border/60 bg-card/50 p-6">
          <div className="flex items-center gap-3">
            <CalendarDays className="h-5 w-5 text-muted-foreground" />
            <h2 className="font-sans text-xl font-light">Explainability Output</h2>
          </div>
          <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
            <li>Hearing order optimized to minimize adjournments across 20-30 hearings/day.</li>
            <li>Judge assignment weighted by expertise and current docket load.</li>
            <li>Public-interest cases escalated within statutory time limits.</li>
          </ul>
          <p className="mt-4 text-xs text-muted-foreground">
            Every schedule includes a justification bundle for transparency and audit review.
          </p>
        </div>

        <div className="rounded-lg border border-border/60 bg-card/50 p-6">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-muted-foreground" />
            <h2 className="font-sans text-xl font-light">Hard Constraints</h2>
          </div>
          <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
            <li className="flex items-center justify-between">
              <span>Judge availability and recusal</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </li>
            <li className="flex items-center justify-between">
              <span>Courtroom capacity</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </li>
            <li className="flex items-center justify-between">
              <span>Statutory deadlines</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </li>
            <li className="flex items-center justify-between">
              <span>Jurisdiction boundaries</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </li>
          </ul>
        </div>
      </div>

      <div className="mt-6 rounded-lg border border-border/60 bg-card/50 p-6">
        <p className="font-mono text-xs tracking-[0.3em] text-muted-foreground">RESCHEDULING TRIGGERS</p>
        <div className="mt-4 grid gap-3 md:grid-cols-3 text-xs text-muted-foreground">
          <span>Adjournment requests</span>
          <span>Judge unavailability</span>
          <span>Courtroom maintenance</span>
          <span>Emergency filings</span>
          <span>Conflict of interest alerts</span>
          <span>Capacity threshold breaches</span>
        </div>
      </div>
    </div>
  )
}
