"use client"

import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import { Plus, Search, Filter, RefreshCw, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Card, CardContent } from "@/components/ui/card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useRouter } from "next/navigation"

import { supabase } from "@/lib/supabase/client"

export default function CasesPage() {
    const router = useRouter()
    const [cases, setCases] = useState<any[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState("")

    // Debug states
    const [debugError, setDebugError] = useState<string | null>(null)
    const [debugInfo, setDebugInfo] = useState<string>("")

    const fetchCases = async () => {
        setIsLoading(true)
        setDebugError(null)
        setDebugInfo("")

        try {
            // 1. Simple count check first
            const { count, error: countError } = await supabase
                .from('cases')
                .select('*', { count: 'exact', head: true })

            setDebugInfo(prev => `${prev} Total Rows in DB (HEAD): ${count ?? 'N/A'}. `)

            if (countError) {
                setDebugError(`Count Error: ${countError.message} (${countError.code})`)
                console.error(countError)
            }

            // 2. Fetch Data without relying on implicit PostgREST relationships
            const { data, error } = await supabase
                .from("cases")
                .select(`
                    id,
                    case_number,
                    title,
                    description,
                    status,
                    filing_date,
                    court_id,
                    assigned_judge_id,
                    courts (name)
                `)
                .order("filing_date", { ascending: false })

            if (error) {
                console.error("Error fetching cases:", error)
                setDebugError(prev => `${prev ? prev + ' | ' : ''} Fetch Error: ${error.message} (${error.code})`)
            } else {
                let enriched = data || []

                // Attach judge info via a separate query instead of a PostgREST join
                const judgeIds = Array.from(
                    new Set(
                        enriched
                            .map(c => c.assigned_judge_id)
                            .filter((id: string | null | undefined): id is string => !!id)
                    )
                )

                if (judgeIds.length > 0) {
                    const { data: judges, error: judgesError } = await supabase
                        .from("users")
                        .select("id, full_name")
                        .in("id", judgeIds)

                    if (judgesError) {
                        console.error("Failed to fetch judges:", judgesError)
                        setDebugError(prev =>
                            `${prev ? prev + ' | ' : ''} Judge Fetch Error: ${judgesError.message} (${judgesError.code})`
                        )
                    } else if (judges) {
                        const judgeMap: Record<string, string | null> = {}
                        judges.forEach((j: any) => {
                            judgeMap[j.id] = j.full_name
                        })

                        enriched = enriched.map(c => ({
                            ...c,
                            assigned_judge: judgeMap[c.assigned_judge_id ?? ""] ? { full_name: judgeMap[c.assigned_judge_id] } : undefined
                        }))
                    }
                }

                setCases(enriched)
                setDebugInfo(prev => `${prev} | Rows Retrieved: ${enriched?.length}`)

                if (enriched && enriched.length > 0) {
                    console.log("First case sample:", enriched[0])
                }
            }
        } catch (err: any) {
            setDebugError(`Critical Exception: ${err.message}`)
            console.error(err)
        } finally {
            setIsLoading(false)
        }
    }

    useEffect(() => {
        fetchCases()
    }, [])

    const filteredCases = cases.filter((c) =>
        c.case_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.title?.toLowerCase().includes(searchTerm.toLowerCase())
    )

    const getStatusColor = (status: string) => {
        switch (status) {
            case "open": return "default"
            case "closed": return "secondary"
            case "pending": return "destructive"
            case "dismissed": return "outline"
            default: return "default"
        }
    }

    return (
        <div className="space-y-8 p-8 md:p-12">

            {/* DEBUG SECTION */}
            {(debugError || (cases.length === 0 && !isLoading)) && (
                <Alert variant={debugError ? "destructive" : "default"} className="mb-6">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Debug Info</AlertTitle>
                    <AlertDescription>
                        <p><strong>Status:</strong> {debugInfo}</p>
                        {debugError && <p><strong>Error:</strong> {debugError}</p>}
                        {!debugError && cases.length === 0 && <p>Query returned 0 rows. The table might be empty or RLS is still blocking.</p>}
                    </AlertDescription>
                </Alert>
            )}

            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-3xl font-light tracking-tight">Case Registry</h1>
                    <p className="text-muted-foreground mt-1 text-sm font-mono">
                        Manage filings, assignments, and case status.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline" size="icon" onClick={fetchCases} disabled={isLoading}>
                        <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                    </Button>
                    <Button onClick={() => router.push("/dashboard/cases/new")}>
                        <Plus className="mr-2 h-4 w-4" /> New Case
                    </Button>
                </div>
            </div>

            <div className="flex items-center gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search by Case Number or Title..."
                        className="pl-9 bg-background/50 backdrop-blur-sm border-border/60"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <Button variant="outline" className="gap-2">
                    <Filter className="h-4 w-4" />
                    Filters
                </Button>
            </div>

            <Card className="border-border/60 bg-card/50 backdrop-blur-sm">
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow className="hover:bg-transparent">
                                <TableHead className="w-[180px] font-mono text-xs uppercase tracking-wider">Case Number</TableHead>
                                <TableHead className="font-mono text-xs uppercase tracking-wider">Title / Description</TableHead>
                                <TableHead className="font-mono text-xs uppercase tracking-wider">Court</TableHead>
                                <TableHead className="font-mono text-xs uppercase tracking-wider">Assigned Judge</TableHead>
                                <TableHead className="font-mono text-xs uppercase tracking-wider text-right">Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                                        Loading records...
                                    </TableCell>
                                </TableRow>
                            ) : filteredCases.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-48 text-center text-muted-foreground">
                                        No cases found in registry.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredCases.map((c) => (
                                    <TableRow key={c.id} className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => router.push(`/dashboard/cases/${c.id}`)}>
                                        <TableCell className="font-mono font-medium">{c.case_number}</TableCell>
                                        <TableCell>
                                            <div className="flex flex-col">
                                                <span className="font-medium text-foreground">{c.title}</span>
                                                <span className="text-xs text-muted-foreground truncate max-w-[300px]">{c.description}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-sm">
                                            {c.courts?.name || "N/A"}
                                        </TableCell>
                                        <TableCell className="text-sm">
                                            {c.assigned_judge?.full_name || <span className="text-muted-foreground italic">Unassigned</span>}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Badge variant={getStatusColor(c.status) as any} className="uppercase tracking-widest text-[10px]">
                                                {c.status}
                                            </Badge>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}
