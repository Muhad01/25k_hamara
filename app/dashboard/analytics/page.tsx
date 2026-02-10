"use client"

import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from "recharts"
import { ArrowUp, ArrowDown, Scale, Gavel, UserCheck, TrendingUp } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"

// Mock Data
const dispositionData = [
    { name: 'Jan', open: 40, closed: 24 },
    { name: 'Feb', open: 30, closed: 13 },
    { name: 'Mar', open: 20, closed: 45 },
    { name: 'Apr', open: 27, closed: 39 },
    { name: 'May', open: 18, closed: 48 },
    { name: 'Jun', open: 23, closed: 38 },
]

const efficiencyData = [
    { name: 'Supreme', value: 92 },
    { name: 'High', value: 78 },
    { name: 'District', value: 65 },
]

const pendingTypes = [
    { name: 'Criminal', value: 400 },
    { name: 'Civil', value: 300 },
    { name: 'Family', value: 300 },
    { name: 'Corporate', value: 200 },
]

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042']

export default function AnalyticsPage() {
    const [period, setPeriod] = useState("6m")

    return (
        <div className="space-y-8 p-8 md:p-12">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-3xl font-light tracking-tight">Judicial Analytics</h1>
                    <p className="text-muted-foreground mt-1 text-sm font-mono">
                        Performance metrics, case load trends, and efficiency reports.
                    </p>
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
                    value="108%"
                    trend="+12%"
                    icon={TrendingUp}
                    desc="Closed vs Opened"
                />
                <StatCard
                    title="Avg. Time to Disposition"
                    value="42 Days"
                    trend="-5 Days"
                    icon={Clock}
                    desc="Faster than avg"
                />
                <StatCard
                    title="Active Judges"
                    value="14/15"
                    trend="Stable"
                    icon={UserCheck}
                    desc="Capacity 93%"
                />
                <StatCard
                    title="Backlog Reduction"
                    value="2,401"
                    trend="-3%"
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
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={dispositionData}>
                                <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}`} />
                                <Tooltip />
                                <Line type="monotone" dataKey="open" stroke="#ef4444" strokeWidth={2} dot={false} />
                                <Line type="monotone" dataKey="closed" stroke="#22c55e" strokeWidth={2} dot={false} />
                            </LineChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Case Distribution by Type</CardTitle>
                        <CardDescription>Current pending caseload breakdown.</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[300px] flex items-center justify-center">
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
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}

function StatCard({ title, value, trend, icon: Icon, desc }: any) {
    const isPositive = trend.startsWith('+')
    return (
        <Card>
            <CardContent className="p-6">
                <div className="flex items-center justify-between space-y-0 pb-2">
                    <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">{title}</p>
                    <Icon className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="flex items-baseline gap-2 mt-2">
                    <h2 className="text-3xl font-bold">{value}</h2>
                    <span className={`text-xs font-medium flex items-center ${isPositive ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {trend}
                    </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{desc}</p>
            </CardContent>
        </Card>
    )
}

function Clock({ className }: { className?: string }) {
    return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
}
