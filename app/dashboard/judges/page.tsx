import { Users, BarChart3, ShieldCheck } from "lucide-react"

export default function JudgesPage() {
  return (
    <div className="min-h-screen bg-background px-6 py-10 md:px-12">
      <div className="max-w-5xl">
        <p className="font-mono text-xs tracking-[0.3em] text-muted-foreground">JUDGES</p>
        <h1 className="mt-3 font-sans text-3xl md:text-4xl font-light">Judges & Workload</h1>
        <p className="mt-2 font-mono text-sm text-muted-foreground">
          Balance expertise, workload, and recusal rules across the docket.
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-border/60 bg-card/50 p-6">
          <div className="flex items-center gap-3">
            <Users className="h-5 w-5 text-muted-foreground" />
            <h2 className="font-sans text-xl font-light">Workload Snapshot</h2>
          </div>
          <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
            <li>15 judges active across Metro District Court.</li>
            <li>Median caseload: 142 cases per judge.</li>
            <li>2 judges flagged for overload risk.</li>
          </ul>
        </div>

        <div className="rounded-lg border border-border/60 bg-card/50 p-6">
          <div className="flex items-center gap-3">
            <BarChart3 className="h-5 w-5 text-muted-foreground" />
            <h2 className="font-sans text-xl font-light">Expertise Alignment</h2>
          </div>
          <p className="mt-4 text-sm text-foreground">
            Assignments prioritize judge expertise while preserving fairness and jurisdictional boundaries.
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            Explainability records detail why each case is matched to a judge, including recusal checks.
          </p>
        </div>
      </div>

      <div className="mt-6 rounded-lg border border-border/60 bg-card/50 p-6">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-muted-foreground" />
          <h2 className="font-sans text-xl font-light">Recusal & Bias Management</h2>
        </div>
        <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
          <li>Recusal lists are enforced before scheduling hearings.</li>
          <li>Bias flags trigger secondary review and transparency notes.</li>
          <li>Overrides require justification and approval workflow.</li>
        </ul>
      </div>
    </div>
  )
}
