"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { AlertTriangle, RefreshCw, Calendar, ArrowRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

// Mock Conflicts
const CONFLICTS = [
  {
    id: "cf-001",
    reason: "Judge Double Booking",
    details: "Judge Simmons scheduled for 2 hearings at 10:00 AM on Oct 25.",
    severity: "high",
    involved: ["Case 2024-001", "Case 2024-055"]
  },
  {
    id: "cf-002",
    reason: "Room Unavailable",
    details: "Courtroom 3 booked for cleaning during scheduled trial.",
    severity: "medium",
    involved: ["Case 2024-002"]
  },
  {
    id: "cf-003",
    reason: "Witness Constraint",
    details: "Witness Dr. Jones unavailable on scheduled date.",
    severity: "low",
    involved: ["Case 2024-012"]
  }
]

export default function ConflictsPage() {
  const [resolving, setResolving] = useState<string | null>(null)
  const [conflicts, setConflicts] = useState(CONFLICTS)

  const handleAutoResolve = (id: string) => {
    setResolving(id)
    setTimeout(() => {
      setConflicts(prev => prev.filter(c => c.id !== id))
      setResolving(null)
    }, 1500)
  }

  return (
    <div className="space-y-8 p-8 md:p-12 max-w-5xl mx-auto">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3 text-amber-500">
          <AlertTriangle className="h-8 w-8" />
          <h1 className="text-3xl font-light tracking-tight text-foreground">Schedule Conflicts</h1>
        </div>
        <p className="text-muted-foreground mt-1 text-sm font-mono">
          AI Detection System found {conflicts.length} scheduling issues requiring attention.
        </p>
      </div>

      {conflicts.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-emerald-500/20 bg-emerald-500/5 rounded-lg">
          <CheckCircle className="h-16 w-16 text-emerald-500 mb-4" />
          <h2 className="text-xl font-medium text-emerald-600">All Clear!</h2>
          <p className="text-emerald-600/80">No scheduling conflicts detected at this time.</p>
        </div>
      ) : (
        <div className="grid gap-6">
          {conflicts.map((conflict) => (
            <motion.div
              key={conflict.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              layout
            >
              <Card className="border-l-4 border-l-amber-500 shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge variant={conflict.severity === 'high' ? 'destructive' : 'secondary'} className="uppercase tracking-widest text-[10px]">
                        {conflict.severity} Priority
                      </Badge>
                      <span className="font-mono text-xs text-muted-foreground">ID: {conflict.id}</span>
                    </div>
                    <h3 className="text-lg font-medium">{conflict.reason}</h3>
                    <p className="text-sm text-muted-foreground max-w-xl">
                      {conflict.details}
                    </p>
                    <div className="flex gap-2">
                      {conflict.involved.map(c => (
                        <Badge key={c} variant="outline" className="text-[10px] font-mono">{c}</Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 min-w-[180px]">
                    <Button
                      onClick={() => handleAutoResolve(conflict.id)}
                      disabled={!!resolving}
                      className="w-full"
                    >
                      {resolving === conflict.id ? (
                        <>Resolving <RefreshCw className="ml-2 h-4 w-4 animate-spin" /></>
                      ) : (
                        <>Auto-Resolve (AI) <ArrowRight className="ml-2 h-4 w-4" /></>
                      )}
                    </Button>
                    <Button variant="outline" className="w-full">
                      Manual Reschedule
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}

function CheckCircle({ className }: any) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
  )
}

function Badge({ children, variant, className }: any) {
  let bg = "bg-primary text-primary-foreground"
  if (variant === "secondary") bg = "bg-secondary text-secondary-foreground"
  if (variant === "destructive") bg = "bg-destructive text-destructive-foreground"
  if (variant === "outline") bg = "text-foreground border border-input bg-transparent"

  return (
    <div className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 ${bg} ${className}`}>
      {children}
    </div>
  )
}
