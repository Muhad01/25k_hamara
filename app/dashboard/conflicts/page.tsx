import { AlertTriangle, ShieldCheck, ArrowRightLeft } from "lucide-react"

export default function ConflictsPage() {
  return (
    <div className="min-h-screen bg-background px-6 py-10 md:px-12">
      <div className="max-w-5xl">
        <p className="font-mono text-xs tracking-[0.3em] text-muted-foreground">CONFLICTS</p>
        <h1 className="mt-3 font-sans text-3xl md:text-4xl font-light">Conflict Resolution</h1>
        <p className="mt-2 font-mono text-sm text-muted-foreground">
          Visualize hearing conflicts, propose swaps, and record explainable overrides.
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-border/60 bg-card/50 p-6">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-muted-foreground" />
            <h2 className="font-sans text-xl font-light">Active Conflicts</h2>
          </div>
          <ul className="mt-4 space-y-3 text-xs text-muted-foreground">
            <li>Case C-2026-0409 conflicts with judge recusal list.</li>
            <li>Case C-2026-0417 overlaps with courtroom maintenance block.</li>
            <li>Adjournment request for Case C-2026-0398 conflicts with counsel availability.</li>
          </ul>
        </div>

        <div className="rounded-lg border border-border/60 bg-card/50 p-6">
          <div className="flex items-center gap-3">
            <ArrowRightLeft className="h-5 w-5 text-muted-foreground" />
            <h2 className="font-sans text-xl font-light">Resolution Proposal</h2>
          </div>
          <p className="mt-4 text-sm text-foreground">
            Swap hearings between Courtroom 2 and Courtroom 5 to preserve docket balance and
            reduce adjournment risk.
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            Explainability summary: swap maintains jurisdiction, reduces workload variance by 12%, and
            keeps statutory deadlines within 30 days.
          </p>
        </div>
      </div>

      <div className="mt-6 rounded-lg border border-border/60 bg-card/50 p-6">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-muted-foreground" />
          <h2 className="font-sans text-xl font-light">Override Log</h2>
        </div>
        <p className="mt-4 text-sm text-foreground">
          All manual overrides require a justification and are recorded for audit and transparency.
        </p>
        <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
          <li>Override C-2026-0382: judge conflict resolved by reassignment with approval.</li>
          <li>Override C-2026-0401: emergency hearing inserted, schedule reshuffled.</li>
        </ul>
      </div>
    </div>
  )
}
