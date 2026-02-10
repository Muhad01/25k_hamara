"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Search as SearchIcon, ArrowRight, Loader2, AlertCircle, Scale, Shield, Calendar } from "lucide-react"
import Link from "next/link"

import { Navbar } from "@/components/navbar"
import { CustomCursor } from "@/components/custom-cursor"
import { SmoothScroll } from "@/components/smooth-scroll"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

import { supabase } from "@/lib/supabase/client"

export default function SearchPage() {
    const [searchTerm, setSearchTerm] = useState("")
    const [loading, setLoading] = useState(false)
    const [results, setResults] = useState<any[] | null>(null)
    const [ragResults, setRagResults] = useState<any[] | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [mode, setMode] = useState<"status" | "semantic">("status")
    const [queueInfo, setQueueInfo] = useState<Record<string, any>>({})
    const [requestNote, setRequestNote] = useState<Record<string, string>>({})
    const [requestStatus, setRequestStatus] = useState<Record<string, string>>({})

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!searchTerm.trim()) return

        setLoading(true)
        setError(null)
        setResults(null)
        setRagResults(null)

        try {
            if (mode === "status") {
                // Public search query - select limited fields only
                const { data, error } = await supabase
                    .from("cases")
                    .select(`
          id,
          court_id,
          case_number,
          title,
          status,
          filing_date,
          courts (name),
          hearings (
            scheduled_start,
            hearing_type,
            courtroom
          )
        `)
                    .ilike('case_number', `%${searchTerm}%`)
                    .limit(5) // Limit results for public safety

                if (error) throw error
                setResults(data)

                const info: Record<string, any> = {}
                for (const c of data || []) {
                    const { count: aheadCount } = await supabase
                        .from("cases")
                        .select("id", { count: "exact", head: true })
                        .eq("court_id", c.court_id)
                        .lt("filing_date", c.filing_date)
                        .eq("status", "open")
                    const nextHearing = c.hearings?.length
                        ? c.hearings.map((h: any) => new Date(h.scheduled_start)).sort((a: any, b: any) => a - b)[0]
                        : null
                    info[c.case_number] = {
                        queue_position: (aheadCount || 0) + 1,
                        next_hearing: nextHearing,
                        ci_days: 3
                    }
                }
                setQueueInfo(info)
            } else {
                const res = await fetch("/api/rag/search", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ query: searchTerm, topK: 5 }),
                })
                const data = await res.json()
                if (!res.ok) throw new Error(data?.error || "RAG search failed")
                setRagResults(data?.results || [])
            }
        } catch (err: any) {
            console.error(err)
            setError("An error occurred while searching. Please try again.")
        } finally {
            setLoading(false)
        }
    }

    return (
        <SmoothScroll>
            <CustomCursor />
            <Navbar />
            <div className="relative min-h-screen w-full overflow-hidden bg-background">

                {/* Hero Section */}
                <div className="relative pt-32 pb-20 px-8 flex flex-col items-center justify-center text-center">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        className="max-w-2xl mx-auto space-y-6"
                    >
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/10 text-accent text-xs font-mono tracking-wider border border-accent/20">
                            <Shield className="w-3 h-3" />
                            PUBLIC JUDICIAL PORTAL
                        </div>
                        <h1 className="text-4xl md:text-6xl font-light tracking-tight">
                            Case Status Search
                        </h1>
                        <p className="text-muted-foreground text-lg font-light max-w-xl mx-auto">
                            Access public records, check hearing dates, and track case status transparently.
                        </p>

                        <div className="flex items-center justify-center gap-3 pt-2">
                            <Button
                                type="button"
                                variant={mode === "status" ? "default" : "outline"}
                                onClick={() => setMode("status")}
                                className="rounded-full"
                            >
                                Case Status
                            </Button>
                            <Button
                                type="button"
                                variant={mode === "semantic" ? "default" : "outline"}
                                onClick={() => setMode("semantic")}
                                className="rounded-full"
                            >
                                Semantic Search
                            </Button>
                        </div>

                        {/* Search Box */}
                        <form onSubmit={handleSearch} className="relative max-w-lg mx-auto mt-8 group">
                            <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-accent/20 rounded-full blur-xl opacity-20 group-hover:opacity-40 transition-opacity" />
                            <div className="relative flex items-center p-2 bg-card border border-border/50 rounded-full shadow-lg backdrop-blur-xl">
                                <SearchIcon className="w-5 h-5 ml-4 text-muted-foreground" />
                                <Input
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    placeholder={mode === "status" ? "Enter Case Number (e.g. CIV-2024-1234)" : "Describe the legal issue or case topic"}
                                    className="bg-transparent border-0 focus-visible:ring-0 text-base h-12 placeholder:text-muted-foreground/50"
                                />
                                <Button
                                    type="submit"
                                    size="lg"
                                    className="rounded-full px-8"
                                    disabled={loading}
                                >
                                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Track"}
                                </Button>
                            </div>
                        </form>
                    </motion.div>
                </div>

                {/* Results Section */}
                <div className="max-w-4xl mx-auto px-8 pb-32">
                    {error && (
                        <Alert variant="destructive" className="mb-8">
                            <AlertCircle className="h-4 w-4" />
                            <AlertTitle>Search Error</AlertTitle>
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    {mode === "status" && results && results.length === 0 && (
                        <div className="text-center py-12 border border-dashed border-border rounded-xl bg-card/30">
                            <Scale className="w-12 h-12 mx-auto text-muted-foreground mb-4 opacity-50" />
                            <h3 className="text-xl font-medium">No Cases Found</h3>
                            <p className="text-muted-foreground">We couldn't find a case matching "{searchTerm}".</p>
                        </div>
                    )}

                    {mode === "status" && results && results.length > 0 && (
                        <div className="space-y-6">
                            <h2 className="text-sm font-mono tracking-wider text-muted-foreground mb-4">SEARCH RESULTS ({results.length})</h2>
                            {results.map((c: any, i) => (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.1 }}
                                >
                                    <Card className="hover:border-primary/50 transition-colors duration-300">
                                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                                            <div className="space-y-1">
                                                <CardTitle className="font-mono text-lg">{c.case_number}</CardTitle>
                                                <CardDescription>{c.courts?.name}</CardDescription>
                                            </div>
                                            <Badge variant={c.status === 'open' ? 'default' : 'secondary'} className="uppercase text-xs tracking-widest">
                                                {c.status}
                                            </Badge>
                                        </CardHeader>
                                        <CardContent>
                                            <div className="grid md:grid-cols-2 gap-6">
                                                <div>
                                                    <h4 className="text-sm font-medium text-muted-foreground mb-2">Case Title</h4>
                                                    <p className="font-medium text-lg">{c.title || "Restricted Access"}</p>
                                                </div>
                                                <div>
                                                    <h4 className="text-sm font-medium text-muted-foreground mb-2">Filing Date</h4>
                                                    <p className="font-mono">{new Date(c.filing_date).toLocaleDateString()}</p>
                                                </div>
                                            </div>

                                            {/* Upcoming Hearings */}
                                            <div className="mt-6 pt-6 border-t border-border/50">
                                                <h4 className="flex items-center gap-2 text-sm font-medium mb-3">
                                                    <Calendar className="w-4 h-4 text-primary" />
                                                    Hearing Status
                                                </h4>
                                                {c.hearings && c.hearings.length > 0 ? (
                                                    <div className="bg-accent/5 rounded-lg p-3 text-sm flex justify-between items-center">
                                                        <span>Next: <span className="font-mono font-medium">{new Date(c.hearings[0].scheduled_start).toLocaleString()}</span></span>
                                                        <span className="text-muted-foreground">{c.hearings[0].hearing_type} @ {c.hearings[0].courtroom}</span>
                                                    </div>
                                                ) : (
                                                    <p className="text-sm text-muted-foreground italic">No upcoming hearings scheduled.</p>
                                                )}
                                            </div>

                                            {/* Transparency Panel */}
                                            <div className="mt-6 pt-6 border-t border-border/50">
                                                <h4 className="text-sm font-medium mb-3">Transparency</h4>
                                                <div className="grid md:grid-cols-2 gap-4 text-sm">
                                                    <div className="bg-muted/30 rounded-lg p-3">
                                                        <p className="text-xs text-muted-foreground">Queue Position</p>
                                                        <p className="font-mono">{queueInfo[c.case_number]?.queue_position || "-"}</p>
                                                    </div>
                                                    <div className="bg-muted/30 rounded-lg p-3">
                                                        <p className="text-xs text-muted-foreground">Projected Next Hearing</p>
                                                        <p className="font-mono">
                                                            {queueInfo[c.case_number]?.next_hearing
                                                                ? new Date(queueInfo[c.case_number].next_hearing).toLocaleDateString()
                                                                : "TBD"} (±{queueInfo[c.case_number]?.ci_days || 3} days)
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="mt-4 text-xs text-muted-foreground">
                                                    Delay explanation: {queueInfo[c.case_number]?.queue_position > 10
                                                        ? "Older urgent cases ahead in the queue."
                                                        : "Scheduling in progress; awaiting slot availability."}
                                                </div>
                                                <div className="mt-4">
                                                    <p className="text-xs font-mono tracking-widest text-muted-foreground mb-2">PRIORITY REQUEST</p>
                                                    <textarea
                                                        className="w-full border border-border rounded-md bg-transparent p-2 text-xs"
                                                        rows={2}
                                                        placeholder="Request priority review with justification..."
                                                        value={requestNote[c.case_number] || ""}
                                                        onChange={(e) => setRequestNote(prev => ({ ...prev, [c.case_number]: e.target.value }))}
                                                    />
                                                    <div className="flex items-center gap-2 mt-2">
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={async () => {
                                                                const justification = requestNote[c.case_number]?.trim()
                                                                if (!justification) return
                                                                const res = await fetch("/api/transparency/request", {
                                                                    method: "POST",
                                                                    headers: { "Content-Type": "application/json" },
                                                                    body: JSON.stringify({ case_id: c.id, justification }),
                                                                })
                                                                const json = await res.json()
                                                                setRequestStatus(prev => ({
                                                                    ...prev,
                                                                    [c.case_number]: res.ok ? "Request submitted" : (json?.error || "Request failed")
                                                                }))
                                                            }}
                                                        >
                                                            Submit Request
                                                        </Button>
                                                        {requestStatus[c.case_number] && (
                                                            <span className="text-xs text-muted-foreground">{requestStatus[c.case_number]}</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </motion.div>
                            ))}
                        </div>
                    )}

                    {mode === "semantic" && ragResults && ragResults.length === 0 && (
                        <div className="text-center py-12 border border-dashed border-border rounded-xl bg-card/30">
                            <Scale className="w-12 h-12 mx-auto text-muted-foreground mb-4 opacity-50" />
                            <h3 className="text-xl font-medium">No Matches</h3>
                            <p className="text-muted-foreground">No semantic matches for "{searchTerm}".</p>
                        </div>
                    )}

                    {mode === "semantic" && ragResults && ragResults.length > 0 && (
                        <div className="space-y-6">
                            <h2 className="text-sm font-mono tracking-wider text-muted-foreground mb-4">SEMANTIC RESULTS ({ragResults.length})</h2>
                            {ragResults.map((r: any, i) => (
                                <motion.div
                                    key={r.id || i}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.1 }}
                                >
                                    <Card className="hover:border-primary/50 transition-colors duration-300">
                                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                                            <div className="space-y-1">
                                                <CardTitle className="font-mono text-lg">{r.citation || r.caseId}</CardTitle>
                                                <CardDescription>{r.caseName}</CardDescription>
                                            </div>
                                            <Badge variant="secondary" className="uppercase text-xs tracking-widest">
                                                Score {Number(r.score).toFixed(2)}
                                            </Badge>
                                        </CardHeader>
                                        <CardContent>
                                            <div className="grid md:grid-cols-2 gap-6">
                                                <div>
                                                    <h4 className="text-sm font-medium text-muted-foreground mb-2">Court</h4>
                                                    <p className="font-medium">{r.court || "Unknown"}</p>
                                                </div>
                                                <div>
                                                    <h4 className="text-sm font-medium text-muted-foreground mb-2">Decision Date</h4>
                                                    <p className="font-mono">{r.decisionDate || "Unknown"}</p>
                                                </div>
                                            </div>
                                            <div className="mt-6 pt-6 border-t border-border/50">
                                                <h4 className="text-sm font-medium mb-3">Matched Passage</h4>
                                                <p className="text-sm text-muted-foreground line-clamp-6 whitespace-pre-line">{r.text}</p>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </motion.div>
                            ))}
                        </div>
                    )}
                </div>

            </div>
        </SmoothScroll>
    )
}
