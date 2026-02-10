import { FileText, Layers, CheckCircle2 } from "lucide-react"

export default function DocketPage() {
  return (
    <div className="min-h-screen bg-background px-6 py-10 md:px-12">
      <div className="max-w-5xl">
        <p className="font-mono text-xs tracking-[0.3em] text-muted-foreground">DOCKET</p>
        <h1 className="mt-3 font-sans text-3xl md:text-4xl font-light">Docket & Case Registry</h1>
        <p className="mt-2 font-mono text-sm text-muted-foreground">
          Track case intake, jurisdiction, parties, documents, and hearing history with auditable trails.
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-border/60 bg-card/50 p-6">
          <div className="flex items-center gap-3">
            <FileText className="h-5 w-5 text-muted-foreground" />
            <h2 className="font-sans text-xl font-light">Lifecycle Checkpoints</h2>
          </div>
          <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
            <li className="flex items-center justify-between">
              <span>Filed and validated</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </li>
            <li className="flex items-center justify-between">
              <span>Jurisdiction assigned</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </li>
            <li className="flex items-center justify-between">
              <span>Judge expertise matched</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </li>
            <li className="flex items-center justify-between">
              <span>Hearing slot reserved</span>
              <span className="font-mono text-[10px] text-amber-400">Pending</span>
            </li>
            <li className="flex items-center justify-between">
              <span>Adjournment risk assessed</span>
              <span className="font-mono text-[10px] text-amber-400">Pending</span>
            </li>
          </ul>
        </div>

        <div className="rounded-lg border border-border/60 bg-card/50 p-6">
          <div className="flex items-center gap-3">
            <Layers className="h-5 w-5 text-muted-foreground" />
            <h2 className="font-sans text-xl font-light">Explainability Note</h2>
          </div>
          <p className="mt-4 text-sm text-foreground">
            Case C-2026-0421 assigned to Metro District Court because the filing address,
            subject matter, and statutory venue rules align with district jurisdiction.
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            This explanation is recorded in the audit log alongside docket metadata and assignment rules.
          </p>
        </div>
      </div>

      <div className="mt-6 rounded-lg border border-border/60 bg-card/50 p-6">
        <p className="font-mono text-xs tracking-[0.3em] text-muted-foreground">REQUIRED FIELDS</p>
        <div className="mt-4 grid gap-3 md:grid-cols-3 text-xs text-muted-foreground">
          <span>Case type and priority</span>
          <span>Jurisdiction and venue</span>
          <span>Parties and counsel availability</span>
          <span>Document verification status</span>
          <span>Hearing history and adjournments</span>
          <span>Public interest indicators</span>
        </div>
      </div>
    </div>
  )
}
