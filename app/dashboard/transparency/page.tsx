import { ShieldCheck, FileText, Eye } from "lucide-react"

export default function TransparencyPage() {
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
          <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
            <li>Adjournment due to counsel conflict, rescheduled within 14 days.</li>
            <li>Emergency filing prioritized, triggering short-term docket shift.</li>
            <li>Infrastructure maintenance caused a one-day courtroom reduction.</li>
          </ul>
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
