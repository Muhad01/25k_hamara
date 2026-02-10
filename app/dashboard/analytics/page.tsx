"use client"

import { useEffect, useMemo, useState } from "react"
import { motion } from "framer-motion"
import { XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from "recharts"
import { Scale, UserCheck, TrendingUp, Clock } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { supabase } from "@/lib/supabase/client"

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042']

export default function AnalyticsPage() {
    const [period, setPeriod] = useState("6m")
    const [loading, setLoading] = useState(true)
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
    const [dispositionData, setDispositionData] = useState<any[]>([])
    const [efficiencyData, setEfficiencyData] = useState<any[]>([])
    const [pendingTypes, setPendingTypes] = useState<any[]>([])
    const [metrics, setMetrics] = useState({
        clearanceRate: 0,
        clearanceTrend: "—",
        avgDispositionDays: 0,
        avgDispositionTrend: "—",
        activeJudges: 0,
        backlogOverYear: 0,
    })

    const periodRange = useMemo(() => {
        const end = new Date()
        const start = new Date()
        if (period === "1m") start.setMonth(start.getMonth() - 1)
        if (period === "6m") start.setMonth(start.getMonth() - 6)
        if (period === "1y") start.setFullYear(start.getFullYear() - 1)
        if (period === "all") start.setFullYear(start.getFullYear() - 5)
        return { start, end }
    }, [period])

    useEffect(() => {
        let isMounted = true

        const fetchData = async () => {
            setLoading(true)
            try {
                const [{ data: cases, error: casesError }, { data: courts }, { data: users }] = await Promise.all([
                    supabase
                        .from("cases")
                        .select("id,court_id,case_type,status,filing_date,updated_at"),
                    supabase
                        .from("courts")
                        .select("id,type"),
                    supabase
                        .from("users")
                        .select("id,role"),
                ])

                if (casesError) throw casesError

                const courtTypeById = new Map<string, string>()
                ;(courts || []).forEach((c: any) => courtTypeById.set(c.id, c.type))

                const now = new Date()
                const previousStart = new Date(periodRange.start)
                const previousEnd = new Date(periodRange.start)
                const diffMs = periodRange.end.getTime() - periodRange.start.getTime()
                previousStart.setTime(previousStart.getTime() - diffMs)

                const withinRange = (date: Date, start: Date, end: Date) =>
                    date.getTime() >= start.getTime() && date.getTime() <= end.getTime()

                const toDate = (value: string | null) => (value ? new Date(value) : null)

                const openedInRange = (start: Date, end: Date) =>
                    (cases || []).filter((c: any) => {
                        const filing = toDate(c.filing_date)
                        return filing ? withinRange(filing, start, end) : false
                    })

                const closedInRange = (start: Date, end: Date) =>
                    (cases || []).filter((c: any) => {
                        if (c.status !== "closed") return false
                        const updated = toDate(c.updated_at)
                        return updated ? withinRange(updated, start, end) : false
                    })

                const opened = openedInRange(periodRange.start, periodRange.end)
                const closed = closedInRange(periodRange.start, periodRange.end)

                const openedPrev = openedInRange(previousStart, previousEnd)
                const closedPrev = closedInRange(previousStart, previousEnd)

                const clearanceRate = opened.length === 0 ? 0 : Math.round((closed.length / opened.length) * 100)
                const prevClearanceRate = openedPrev.length === 0 ? 0 : Math.round((closedPrev.length / openedPrev.length) * 100)
                const clearanceTrend = `${clearanceRate - prevClearanceRate >= 0 ? '+' : ''}${clearanceRate - prevClearanceRate}%`

                const avgDispositionDays = (() => {
                    const closedWithDates = closed.filter((c: any) => c.filing_date && c.updated_at)
                    if (closedWithDates.length === 0) return 0
                    const totalDays = closedWithDates.reduce((acc: number, c: any) => {
                        const filing = new Date(c.filing_date)
                        const updated = new Date(c.updated_at)
                        return acc + Math.max(0, (updated.getTime() - filing.getTime()) / (1000 * 60 * 60 * 24))
                    }, 0)
                    return Math.round(totalDays / closedWithDates.length)
                })()

                const avgDispositionPrev = (() => {
                    const closedPrevWithDates = closedPrev.filter((c: any) => c.filing_date && c.updated_at)
                    if (closedPrevWithDates.length === 0) return 0
                    const totalDays = closedPrevWithDates.reduce((acc: number, c: any) => {
                        const filing = new Date(c.filing_date)
                        const updated = new Date(c.updated_at)
                        return acc + Math.max(0, (updated.getTime() - filing.getTime()) / (1000 * 60 * 60 * 24))
                    }, 0)
                    return Math.round(totalDays / closedPrevWithDates.length)
                })()

                const dispositionDiff = avgDispositionPrev - avgDispositionDays
                const avgDispositionTrend =
                    dispositionDiff === 0
                        ? "0 Days"
                        : `${dispositionDiff > 0 ? '-' : '+'}${Math.abs(dispositionDiff)} Days`

                const activeJudges = (users || []).filter((u: any) => u.role === "judge").length

                const backlogOverYear = (cases || []).filter((c: any) => {
                    if (c.status === "closed") return false
                    const filing = toDate(c.filing_date)
                    if (!filing) return false
                    const diffDays = (now.getTime() - filing.getTime()) / (1000 * 60 * 60 * 24)
                    return diffDays > 365
                }).length

                const pendingByType = (cases || []).reduce((acc: Record<string, number>, c: any) => {
                    if (c.status === "closed") return acc
                    const type = c.case_type || "Unknown"
                    acc[type] = (acc[type] || 0) + 1
                    return acc
                }, {})

                const pendingTypesData = Object.entries(pendingByType).map(([name, value]) => ({ name, value }))

                const monthBuckets = (() => {
                    const buckets = []
                    const iter = new Date(periodRange.start)
                    iter.setDate(1)
                    while (iter <= periodRange.end) {
                        buckets.push(new Date(iter))
                        iter.setMonth(iter.getMonth() + 1)
                    }
                    return buckets
                })()

                const monthlyDisposition = monthBuckets.map((monthDate) => {
                    const monthStart = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1)
                    const monthEnd = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0, 23, 59, 59)
                    const openedCount = openedInRange(monthStart, monthEnd).length
                    const closedCount = closedInRange(monthStart, monthEnd).length
                    return {
                        name: monthDate.toLocaleDateString("default", { month: "short" }),
                        open: openedCount,
                        closed: closedCount,
                    }
                })

                const courtTypes = ["supreme", "high", "district"]
                const efficiency = courtTypes.map((type) => {
                    const typeCases = (cases || []).filter((c: any) => courtTypeById.get(c.court_id) === type)
                    const openedType = typeCases.filter((c: any) => {
                        const filing = toDate(c.filing_date)
                        return filing ? withinRange(filing, periodRange.start, periodRange.end) : false
                    })
                    const closedType = typeCases.filter((c: any) => {
                        if (c.status !== "closed") return false
                        const updated = toDate(c.updated_at)
                        return updated ? withinRange(updated, periodRange.start, periodRange.end) : false
                    })
                    const rate = openedType.length === 0 ? 0 : Math.round((closedType.length / openedType.length) * 100)
                    return { name: type.charAt(0).toUpperCase() + type.slice(1), value: rate }
                })

                if (isMounted) {
                    setDispositionData(monthlyDisposition)
                    setEfficiencyData(efficiency)
                    setPendingTypes(pendingTypesData.length ? pendingTypesData : [{ name: "None", value: 0 }])
                    setMetrics({
                        clearanceRate,
                        clearanceTrend,
                        avgDispositionDays,
                        avgDispositionTrend,
                        activeJudges,
                        backlogOverYear,
                    })
                    setLastUpdated(new Date())
                }
            } catch (err) {
                console.error(err)
            } finally {
                if (isMounted) setLoading(false)
            }
        }

        fetchData()

        const channel = supabase
            .channel("analytics-realtime")
            .on("postgres_changes", { event: "*", schema: "public", table: "cases" }, fetchData)
            .on("postgres_changes", { event: "*", schema: "public", table: "courts" }, fetchData)
            .on("postgres_changes", { event: "*", schema: "public", table: "users" }, fetchData)
            .subscribe()

        return () => {
            isMounted = false
            supabase.removeChannel(channel)
        }
    }, [periodRange.start, periodRange.end])

    return (
        <div className="space-y-8 p-8 md:p-12">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-3xl font-light tracking-tight">Judicial Analytics</h1>
                    <p className="text-muted-foreground mt-1 text-sm font-mono">
                        Performance metrics, case load trends, and efficiency reports.
                    </p>
                    <div className="mt-2 text-xs text-muted-foreground">
                        <span className="font-mono">Realtime</span>
                        {lastUpdated && (
                            <span className="ml-2">Updated {lastUpdated.toLocaleTimeString()}</span>
                        )}
                    </div>
                </div>
                <Select value={period} onValueChange={setPeriod}>
                    <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="Period" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="1m">Last Month</SelectItem>
                        <SelectItem value="6m">Last 6 Months</SelectItem>
                        <SelectItem value="1y">Last Year</SelectItem>
                        <SelectItem value="all">All Time</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title="Case Clearance Rate"
                    value={`${metrics.clearanceRate}%`}
                    trend={metrics.clearanceTrend}
                    icon={TrendingUp}
                    desc="Closed vs Opened"
                />
                <StatCard
                    title="Avg. Time to Disposition"
                    value={`${metrics.avgDispositionDays} Days`}
                    trend={metrics.avgDispositionTrend}
                    icon={Clock}
                    desc="Faster than avg"
                />
                <StatCard
                    title="Active Judges"
                    value={`${metrics.activeJudges}`}
                    trend="Realtime"
                    icon={UserCheck}
                    desc="Active judge count"
                />
                <StatCard
                    title="Backlog Reduction"
                    value={`${metrics.backlogOverYear}`}
                    trend="Snapshot"
                    icon={Scale}
                    desc="Cases pending > 1yr"
                />
            </div>

            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <Card>
                    <CardHeader>
                        <CardTitle>Case Flow Trends</CardTitle>
                        <CardDescription>New filings vs. Disposed cases per month.</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[300px]">
                        {loading ? (
                            <div className="h-full flex items-center justify-center text-sm text-muted-foreground">Loading metrics...</div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={dispositionData}>
                                    <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}`} />
                                    <Tooltip />
                                    <Line type="monotone" dataKey="open" stroke="#ef4444" strokeWidth={2} dot={false} />
                                    <Line type="monotone" dataKey="closed" stroke="#22c55e" strokeWidth={2} dot={false} />
                                </LineChart>
                            </ResponsiveContainer>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Case Distribution by Type</CardTitle>
                        <CardDescription>Current pending caseload breakdown.</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[300px] flex items-center justify-center">
                        {loading ? (
                            <div className="h-full flex items-center justify-center text-sm text-muted-foreground">Loading metrics...</div>
                        ) : (
                            <>
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={pendingTypes}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={80}
                                            paddingAngle={5}
                                            dataKey="value"
                                        >
                                            {pendingTypes.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip />
                                    </PieChart>
                                </ResponsiveContainer>
                                <div className="space-y-2 text-sm">
                                    {pendingTypes.map((entry, index) => (
                                        <div key={entry.name} className="flex items-center gap-2">
                                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                                            <span>{entry.name} ({entry.value})</span>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Charts Row 2 */}
            <div className="grid grid-cols-1 gap-8">
                <Card>
                    <CardHeader>
                        <CardTitle>Court Efficiency Ratings</CardTitle>
                        <CardDescription>Based on Case Clearance Rate (CCR) and Time Standards.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {loading ? (
                            <div className="h-24 flex items-center justify-center text-sm text-muted-foreground">Loading metrics...</div>
                        ) : (
                            <div className="space-y-6">
                                {efficiencyData.map((item) => (
                                    <div key={item.name} className="space-y-2">
                                        <div className="flex justify-between text-sm font-medium">
                                            <span>{item.name} Court</span>
                                            <span>{item.value}% Target Met</span>
                                        </div>
                                        <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                                            <motion.div
                                                className="h-full bg-primary"
                                                initial={{ width: 0 }}
                                                animate={{ width: `${item.value}%` }}
                                                transition={{ duration: 1, delay: 0.5 }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}

function StatCard({ title, value, trend, icon: Icon, desc }: any) {
    const isPositive = typeof trend === "string" && trend.startsWith('+')
    const isNegative = typeof trend === "string" && trend.startsWith('-')
    return (
        <Card>
            <CardContent className="p-6">
                <div className="flex items-center justify-between space-y-0 pb-2">
                    <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">{title}</p>
                    <Icon className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="flex items-baseline gap-2 mt-2">
                    <h2 className="text-3xl font-bold">{value}</h2>
                    <span className={`text-xs font-medium flex items-center ${isPositive ? 'text-emerald-500' : isNegative ? 'text-rose-500' : 'text-muted-foreground'}`}>
                        {trend}
                    </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{desc}</p>
            </CardContent>
        </Card>
    )
}
