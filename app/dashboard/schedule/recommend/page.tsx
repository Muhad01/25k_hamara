"use client"

import { Suspense, useEffect, useState } from "react"
import { motion } from "framer-motion"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { Calendar, Clock, MapPin, User, CheckCircle, AlertTriangle, ArrowRight, ArrowLeft } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Slider } from "@/components/ui/slider"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

import { getCaseDetails } from "@/lib/case-service"
// import { findOptimalSlots } from "@/lib/schedule-service" // We will implement this as a server action or API route

// Mock Data for Demo (Need to connect real service)
const MOCK_SLOTS = [
    { id: 1, date: new Date(Date.now() + 86400000 * 2), start: "09:30", end: "10:30", score: 98, reason: "Morning availability, minimal conflicts." },
    { id: 2, date: new Date(Date.now() + 86400000 * 3), start: "14:00", end: "15:00", score: 85, reason: "Afternoon slot available." },
    { id: 3, date: new Date(Date.now() + 86400000 * 5), start: "11:00", end: "12:00", score: 72, reason: "Gap between hearings found." },
]

function RecommendContent() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const caseId = searchParams.get('case_id')

    const [loading, setLoading] = useState(true)
    const [calculating, setCalculating] = useState(false)
    const [caseData, setCaseData] = useState<any>(null)
    const [duration, setDuration] = useState([60])
    const [slots, setSlots] = useState<any[]>([])
    const [selectedSlot, setSelectedSlot] = useState<number | null>(null)
    const [confirmed, setConfirmed] = useState(false)

    useEffect(() => {
        if (caseId) {
            getCaseDetails(caseId)
                .then(setCaseData)
                .catch(console.error)
                .finally(() => setLoading(false))
        }
    }, [caseId])

    const handleFindSlots = () => {
        setCalculating(true)
        // Simulate API call to Smart Brain
        setTimeout(() => {
            setSlots(MOCK_SLOTS) // In reality call findOptimalSlots(caseId, duration[0])
            setCalculating(false)
        }, 1500)
    }

    const handleConfirm = () => {
        // Submit selection to API (create hearing)
        setConfirmed(true)
        setTimeout(() => {
            router.push(`/dashboard/cases/${caseId}`)
        }, 2000)
    }

    if (loading) return <div className="p-12 text-center text-muted-foreground">Loading Case...</div>

    if (!caseData) return <div className="p-12 text-center">Case ID missing or invalid.</div>

    return (
        <div className="max-w-4xl mx-auto p-8 md:p-12 space-y-8">
            <Button variant="ghost" className="pl-0 -ml-2 mb-4" onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to Calendar
            </Button>

            <div className="flex flex-col gap-2">
                <h1 className="text-3xl font-light">Schedule Hearing</h1>
                <p className="text-muted-foreground font-mono text-sm">
                    AI-Powered Optimization Engine
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Left Panel: Inputs */}
                <div className="md:col-span-1 space-y-6">
                    <Card className="border-l-4 border-l-primary/50">
                        <CardHeader>
                            <CardTitle className="text-base font-medium">Case Details</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4 text-sm">
                            <div>
                                <p className="text-xs text-muted-foreground uppercase tracking-wider">Number</p>
                                <p className="font-mono">{caseData.case_number}</p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground uppercase tracking-wider">Title</p>
                                <p className="font-medium">{caseData.title}</p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground uppercase tracking-wider">Presiding Judge</p>
                                <p>{caseData.assigned_judge?.full_name || "Unassigned"}</p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base font-medium">Hearing Parameters</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-3">
                                <div className="flex justify-between">
                                    <Label>Duration</Label>
                                    <span className="text-xs font-mono text-primary">{duration[0]} min</span>
                                </div>
                                <Slider
                                    defaultValue={[60]}
                                    max={180}
                                    step={15}
                                    min={15}
                                    value={duration}
                                    onValueChange={setDuration}
                                />
                            </div>

                            <Button
                                className="w-full"
                                onClick={handleFindSlots}
                                disabled={calculating}
                            >
                                {calculating ? (
                                    <span className="flex items-center gap-2">
                                        <Clock className="animate-spin h-4 w-4" /> Optimizing...
                                    </span>
                                ) : (
                                    <span className="flex items-center gap-2">
                                        Find Optimal Slots <ArrowRight className="h-4 w-4" />
                                    </span>
                                )}
                            </Button>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Panel: Results */}
                <div className="md:col-span-2 space-y-6">
                    {slots.length === 0 && !calculating && (
                        <div className="h-full flex flex-col items-center justify-center border-2 border-dashed border-border/50 rounded-lg p-12 text-center text-muted-foreground">
                            <Calendar className="h-12 w-12 mb-4 opacity-20" />
                            <p>Set duration and click "Find Optimal Slots" to verify availability.</p>
                        </div>
                    )}

                    {calculating && (
                        <div className="h-full flex flex-col items-center justify-center space-y-4">
                            <div className="h-2 w-24 bg-primary/20 rounded-full overflow-hidden">
                                <motion.div
                                    className="h-full bg-primary"
                                    initial={{ width: "0%" }}
                                    animate={{ width: "100%" }}
                                    transition={{ duration: 1.5, repeat: Infinity }}
                                />
                            </div>
                            <p className="text-sm font-mono text-muted-foreground animate-pulse">Checking conflicts...</p>
                        </div>
                    )}

                    {slots.length > 0 && (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="space-y-4"
                        >
                            <h3 className="font-medium text-lg flex items-center gap-2">
                                <CheckCircle className="h-5 w-5 text-emerald-500" /> Recommended Slots
                            </h3>

                            <div className="grid gap-4">
                                {slots.map((slot) => (
                                    <div
                                        key={slot.id}
                                        onClick={() => setSelectedSlot(slot.id)}
                                        className={`
                                            relative cursor-pointer p-4 rounded-lg border transition-all
                                            ${selectedSlot === slot.id
                                                ? 'bg-primary/5 border-primary ring-1 ring-primary'
                                                : 'bg-card border-border hover:border-primary/50'}
                                        `}
                                    >
                                        <div className="flex justify-between items-start">
                                            <div className="flex items-start gap-4">
                                                <div className="flex flex-col items-center justify-center h-14 w-14 bg-muted/50 rounded-md border border-border/50">
                                                    <span className="text-xs uppercase font-bold text-muted-foreground">
                                                        {slot.date.toLocaleDateString('en-US', { month: 'short' })}
                                                    </span>
                                                    <span className="text-xl font-light">
                                                        {slot.date.getDate()}
                                                    </span>
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <h4 className="font-medium text-lg">
                                                            {slot.start} - {slot.end}
                                                        </h4>
                                                        {slot.score > 90 && (
                                                            <span className="text-[10px] px-1.5 rounded-full bg-emerald-500/10 text-emerald-500 font-medium">BEST MATCH</span>
                                                        )}
                                                    </div>
                                                    <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
                                                        <MapPin className="h-3 w-3" /> Courtroom 4 • {duration[0]} min
                                                    </p>
                                                    <p className="text-xs text-muted-foreground mt-2 italic">
                                                        " {slot.reason} "
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-2xl font-light text-primary">{slot.score}%</div>
                                                <div className="text-[10px] text-muted-foreground uppercase tracking-widest">Match Score</div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="pt-4 flex justify-end">
                                <Button
                                    size="lg"
                                    disabled={!selectedSlot || confirmed}
                                    onClick={handleConfirm}
                                    className={confirmed ? "bg-emerald-600 hover:bg-emerald-700" : ""}
                                >
                                    {confirmed ? (
                                        <>Confirmed <CheckCircle className="ml-2 h-5 w-5" /></>
                                    ) : (
                                        <>Confirm Schedule</>
                                    )}
                                </Button>
                            </div>
                        </motion.div>
                    )}
                </div>
            </div>
        </div>
    )
}

export default function ScheduleRecommendPage() {
    return (
        <Suspense fallback={<div className="p-12 text-center text-muted-foreground">Loading scheduler…</div>}>
            <RecommendContent />
        </Suspense>
    )
}
