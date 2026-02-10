import Link from "next/link"
import { motion } from "framer-motion"
import {
    AlertTriangle,
    BarChart3,
    CalendarDays,
    FileText,
    Gavel,
    LucideIcon,
    Scale,
    Search,
    ShieldCheck,
    Users
} from "lucide-react"

// Shared Components defined at bottom

// -----------------------------------------------------------------------------
// 1. ADMIN DASHBOARD
// -----------------------------------------------------------------------------
export function AdminDashboard() {
    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard label="Total Users" value="1,204" meta="Across all roles" />
                <StatCard label="System Health" value="99.9%" meta="Uptime this month" />
                <StatCard label="Active Courts" value="3" meta="Supreme, High, District" />
                <StatCard label="Audit Logs" value="45k" meta="Events recorded" />
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="rounded-lg border border-border/60 bg-card/50 p-6 backdrop-blur-sm">
                    <h2 className="text-xl font-light mb-4 flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-primary" /> Security Overview
                    </h2>
                    <div className="space-y-4">
                        <div className="flex justify-between items-center text-sm">
                            <span>Failed Login Attempts</span>
                            <span className="text-red-400 font-mono">24</span>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                            <span>Active Sessions</span>
                            <span className="text-emerald-400 font-mono">142</span>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                            <span>Pending Role Approvals</span>
                            <span className="text-amber-400 font-mono">5</span>
                        </div>
                    </div>
                </div>

                <div className="rounded-lg border border-border/60 bg-card/50 p-6 backdrop-blur-sm">
                    <h2 className="text-xl font-light mb-4 flex items-center gap-2">
                        <Users className="w-5 h-5 text-primary" /> User Management
                    </h2>
                    <div className="grid grid-cols-2 gap-4">
                        <ActionCard icon={Users} label="Manage Users" href="/dashboard/users" />
                        <ActionCard icon={FileText} label="Case Registry" href="/dashboard/cases" />
                        <ActionCard icon={ShieldCheck} label="RBAC Policies" href="/dashboard/roles" />
                        <ActionCard icon={BarChart3} label="Analytics" href="/dashboard/analytics" />
                    </div>
                </div>
            </div>
        </div>
    )
}

// -----------------------------------------------------------------------------
// 2. JUDGE DASHBOARD
// -----------------------------------------------------------------------------
export function JudgeDashboard() {
    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard label="My Docket" value="45" meta="Active cases" />
                <StatCard label="Hearings Today" value="6" meta="Start: 09:00 AM" />
                <StatCard label="Pending Judgments" value="3" meta="Due this week" />
                <StatCard label="Clearance Rate" value="92%" meta="Top 10%" />
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                <div className="col-span-2 rounded-lg border border-border/60 bg-card/50 p-6 backdrop-blur-sm">
                    <h2 className="text-xl font-light mb-4 flex items-center gap-2">
                        <Gavel className="w-5 h-5 text-primary" /> Upcoming Hearings
                    </h2>
                    <div className="space-y-3">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="flex items-center justify-between p-3 border border-border/40 rounded bg-background/40">
                                <div>
                                    <p className="font-mono text-xs text-muted-foreground">09:30 AM • COURTROOM 4</p>
                                    <p className="text-sm font-medium mt-1">State vs. John Doe</p>
                                </div>
                                <div className="text-right">
                                    <span className="text-xs px-2 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                                        Criminal
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="rounded-lg border border-border/60 bg-card/50 p-6 backdrop-blur-sm">
                    <h2 className="text-xl font-light mb-4">Quick Access</h2>
                    <div className="grid gap-3">
                        <ActionCard icon={FileText} label="Write Judgment" href="/dashboard/judgments/new" />
                        <ActionCard icon={CalendarDays} label="My Calendar" href="/dashboard/schedule" />
                        <ActionCard icon={Search} label="Case Search" href="/dashboard/cases" />
                    </div>
                </div>
            </div>
        </div>
    )
}

// -----------------------------------------------------------------------------
// 3. LAWYER DASHBOARD
// -----------------------------------------------------------------------------
export function LawyerDashboard() {
    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard label="My Cases" value="12" meta="Active litigation" />
                <StatCard label="Next Hearing" value="Tmrw" meta="10:00 AM, High Court" />
                <StatCard label="Filings" value="2" meta="Pending review" />
                <StatCard label="Client Msgs" value="5" meta="Unread" />
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="rounded-lg border border-border/60 bg-card/50 p-6 backdrop-blur-sm">
                    <h2 className="text-xl font-light mb-4 flex items-center gap-2">
                        <Scale className="w-5 h-5 text-primary" /> Active Cases
                    </h2>
                    <p className="text-sm text-muted-foreground mb-4">Your recently updated cases.</p>
                    <div className="space-y-2">
                        <div className="p-3 border border-border/40 rounded bg-background/40">
                            <div className="flex justify-between">
                                <span className="font-mono text-xs">CASE-2024-001</span>
                                <span className="text-xs text-amber-400">Discovery</span>
                            </div>
                            <p className="text-sm mt-1">TechCorp vs. StartUp Inc.</p>
                        </div>
                        <div className="p-3 border border-border/40 rounded bg-background/40">
                            <div className="flex justify-between">
                                <span className="font-mono text-xs">CASE-2024-045</span>
                                <span className="text-xs text-emerald-400">Hearing Scheduled</span>
                            </div>
                            <p className="text-sm mt-1">Estate of H. Smith</p>
                        </div>
                    </div>
                </div>

                <div className="rounded-lg border border-border/60 bg-card/50 p-6 backdrop-blur-sm">
                    <h2 className="text-xl font-light mb-4">Actions</h2>
                    <div className="grid grid-cols-2 gap-3">
                        <ActionCard icon={FileText} label="E-File Motion" href="/dashboard/cases/new" />
                        <ActionCard icon={CalendarDays} label="Request Adjournment" href="/dashboard/schedule/request" />
                        <ActionCard icon={Users} label="Client Portal" href="/dashboard/clients" />
                    </div>
                </div>
            </div>
        </div>
    )
}

// -----------------------------------------------------------------------------
// 4. CLERK DASHBOARD
// -----------------------------------------------------------------------------
export function ClerkDashboard() {
    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard label="New Filings" value="18" meta="Needs review" />
                <StatCard label="Scheduling" value="Alert" meta="3 conflicts detected" />
                <StatCard label="Data Entry" value="Pending" meta="5 old records" />
                <StatCard label="Courtrooms" value="10/12" meta="Occupied now" />
            </div>

            <div className="rounded-lg border border-border/60 bg-card/50 p-6 backdrop-blur-sm">
                <h2 className="text-xl font-light mb-4 flex items-center gap-2">
                    <CalendarDays className="w-5 h-5 text-primary" /> Master Scheduler
                </h2>
                <p className="text-sm text-muted-foreground mb-6">Manage court sessions, assign judges, and handle rescheduling requests.</p>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <ActionCard icon={CalendarDays} label="Schedule Calendar" href="/dashboard/schedule" />
                    <ActionCard icon={AlertTriangle} label="Conflicts (3)" href="/dashboard/conflicts" />
                    <ActionCard icon={FileText} label="Case Registry" href="/dashboard/cases" />
                    <ActionCard icon={Users} label="Judge Roster" href="/dashboard/users" />
                </div>
            </div>
        </div>
    )
}

// -----------------------------------------------------------------------------
// 5. PUBLIC DASHBOARD
// -----------------------------------------------------------------------------
export function PublicDashboard() {
    return (
        <div className="space-y-8">
            <div className="rounded-lg border border-border/60 bg-card/50 p-8 backdrop-blur-sm text-center">
                <h1 className="text-3xl font-light mb-4">Public Justice Portal</h1>
                <p className="text-muted-foreground max-w-2xl mx-auto mb-8">
                    Access public records, view court schedules, and track case status transparently.
                </p>

                <div className="flex justify-center gap-4">
                    <ActionCard icon={Search} label="Search Cases" href="/search" />
                    <ActionCard icon={CalendarDays} label="Today's Cause List" href="/cause-list" />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard label="Open Cases" value="2,143" meta="Public record" />
                <StatCard label="Judgments" value="145" meta="Issued this month" />
                <StatCard label="Avg. Time" value="45 days" meta="Disposal rate" />
            </div>
        </div>
    )
}


// Shared Components


function StatCard({ label, value, meta }: { label: string, value: string, meta: string }) {
    return (
        <div className="rounded-lg border border-border/60 bg-card/50 p-5 backdrop-blur-sm">
            <p className="font-mono text-[10px] tracking-[0.3em] text-muted-foreground uppercase">{label}</p>
            <p className="mt-3 text-2xl font-sans font-light text-foreground">{value}</p>
            <p className="mt-2 font-mono text-xs text-muted-foreground">{meta}</p>
        </div>
    )
}

function ActionCard({ icon: Icon, label, href }: { icon: LucideIcon, label: string, href: string }) {
    return (
        <Link href={href} className="block group">
            <motion.div
                whileHover={{ scale: 1.02 }}
                className="flex flex-col items-center justify-center p-4 h-full border border-border/40 rounded-lg bg-background/40 hover:bg-accent/5 transition-colors"
                title={`Go to ${label}`}
            >
                <Icon className="w-6 h-6 mb-3 text-muted-foreground group-hover:text-primary transition-colors" />
                <span className="text-xs font-mono tracking-wider text-center">{label}</span>
            </motion.div>
        </Link>
    )
}
