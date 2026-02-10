import { ShieldCheck, KeyRound, FileText, CalendarDays } from "lucide-react"

export default function RolesPage() {
  return (
    <div className="min-h-screen bg-background px-6 py-10 md:px-12">
      <div className="max-w-5xl">
        <p className="font-mono text-xs tracking-[0.3em] text-muted-foreground">RBAC</p>
        <h1 className="mt-3 font-sans text-3xl md:text-4xl font-light">Roles & Access Policies</h1>
        <p className="mt-2 font-mono text-sm text-muted-foreground">
          Transparent, explainable access control for cases, hearings, and dockets by jurisdiction.
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-border/60 bg-card/50 p-6">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-muted-foreground" />
            <h2 className="font-sans text-xl font-light">Role Definitions</h2>
          </div>
          <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
            <li>Admin: full platform management, policy overrides with audit notes.</li>
            <li>Judge: view assigned docket, hearings, and write judgments.</li>
            <li>Clerk: create and update cases, schedule hearings within court.</li>
            <li>Lawyer: view linked cases and upcoming hearing dates.</li>
            <li>Public: read-only access to open cases and published judgments.</li>
          </ul>
        </div>

        <div className="rounded-lg border border-border/60 bg-card/50 p-6">
          <div className="flex items-center gap-3">
            <KeyRound className="h-5 w-5 text-muted-foreground" />
            <h2 className="font-sans text-xl font-light">Policy Principles</h2>
          </div>
          <p className="mt-4 text-sm text-foreground">
            Policies are scoped by jurisdiction and court assignment to prevent cross-tenant access.
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            Every policy action produces an explainability note for audit and transparency dashboards.
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-border/60 bg-card/50 p-6">
          <div className="flex items-center gap-3">
            <FileText className="h-5 w-5 text-muted-foreground" />
            <h2 className="font-sans text-xl font-light">Case Access Matrix</h2>
          </div>
          <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
            <li>View open cases: public, lawyers, court staff.</li>
            <li>Create/edit cases: clerks and admins only.</li>
            <li>Assign judges: admins with jurisdiction checks.</li>
            <li>Close cases: judges or admins with justification.</li>
          </ul>
        </div>

        <div className="rounded-lg border border-border/60 bg-card/50 p-6">
          <div className="flex items-center gap-3">
            <CalendarDays className="h-5 w-5 text-muted-foreground" />
            <h2 className="font-sans text-xl font-light">Hearing & Docket Rules</h2>
          </div>
          <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
            <li>Schedule hearings: clerks and admins with conflict checks.</li>
            <li>Judge calendars: read-only for lawyers; full for judges.</li>
            <li>Adjournments: require reason and are logged for transparency.</li>
            <li>Public view: upcoming hearings only, no private metadata.</li>
          </ul>
        </div>
      </div>

      <div className="mt-6 rounded-lg border border-border/60 bg-card/50 p-6">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-muted-foreground" />
          <h2 className="font-sans text-xl font-light">Explainability & Audit</h2>
        </div>
        <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
          <li>Every access decision is traceable to a role, case, and jurisdiction.</li>
          <li>Overrides require a recorded justification and are reviewable by admins.</li>
          <li>Policy violations are reported explicitly with clear remediation guidance.</li>
        </ul>
      </div>
    </div>
  )
}
