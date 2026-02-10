"use client"

import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import { useRouter } from "next/navigation"
import { Check, ChevronsUpDown, Gavel, FileText, ArrowLeft, Save, AlertCircle, CheckCircle } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

import { getMyPendingCases, submitJudgment } from "@/lib/judgment-service"

export default function NewJudgmentPage() {
    const router = useRouter()
    const [open, setOpen] = useState(false)
    const [cases, setCases] = useState<any[]>([])
    const [selectedCaseId, setSelectedCaseId] = useState("")
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [success, setSuccess] = useState(false)

    const [formData, setFormData] = useState({
        content: "",
        verdict: ""
    })

    useEffect(() => {
        const loadCases = async () => {
            try {
                const data = await getMyPendingCases()
                setCases(data || [])
            } catch (err) {
                console.error(err)
            } finally {
                setLoading(false)
            }
        }
        loadCases()
    }, [])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!selectedCaseId) {
            setError("Please select a case first.")
            return
        }
        if (!formData.content || !formData.verdict) {
            setError("Verdict and Judgment Content are required.")
            return
        }

        setSaving(true)
        setError(null)
        setSuccess(false)

        try {
            await submitJudgment({
                case_id: selectedCaseId,
                content: formData.content,
                verdict: formData.verdict
            })
            setSuccess(true)
            setTimeout(() => {
                router.push("/dashboard/cases")
            }, 1500)
        } catch (err: any) {
            console.error(err)
            setError(err.message || "Failed to submit judgment")
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="max-w-3xl mx-auto p-8 md:p-12">
            <Button variant="ghost" className="mb-6 pl-0" onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
            </Button>

            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
            >
                <Card className="border-border/60 bg-card/50 backdrop-blur-sm">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Gavel className="w-5 h-5 text-primary" /> Write Judgment
                        </CardTitle>
                        <CardDescription>
                            Select a pending case and enter your final verdict and detailed judgment order.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-6">

                            {/* Case Selector */}
                            <div className="flex flex-col gap-2">
                                <Label>Case Selection</Label>
                                <Popover open={open} onOpenChange={setOpen}>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            role="combobox"
                                            aria-expanded={open}
                                            className="w-full justify-between"
                                            disabled={loading}
                                        >
                                            {selectedCaseId
                                                ? cases.find((c) => c.id === selectedCaseId)?.title || "Select case..."
                                                : "Select case..."}
                                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-[400px] p-0">
                                        <Command>
                                            <CommandInput placeholder="Search pending cases..." />
                                            <CommandEmpty>No pending cases found.</CommandEmpty>
                                            <CommandList>
                                                <CommandGroup>
                                                    {cases.map((c) => (
                                                        <CommandItem
                                                            key={c.id}
                                                            value={c.case_number + " " + c.title}
                                                            onSelect={() => {
                                                                setSelectedCaseId(c.id)
                                                                setOpen(false)
                                                            }}
                                                        >
                                                            <Check
                                                                className={cn(
                                                                    "mr-2 h-4 w-4",
                                                                    selectedCaseId === c.id ? "opacity-100" : "opacity-0"
                                                                )}
                                                            />
                                                            <div className="flex flex-col">
                                                                <span className="font-medium">{c.case_number}</span>
                                                                <span className="text-xs text-muted-foreground">{c.title}</span>
                                                            </div>
                                                        </CommandItem>
                                                    ))}
                                                </CommandGroup>
                                            </CommandList>
                                        </Command>
                                    </PopoverContent>
                                </Popover>
                                <p className="text-[10px] text-muted-foreground">
                                    Only showing cases currently assigned to you that are not yet closed.
                                </p>
                            </div>

                            {/* Verdict */}
                            <div className="grid gap-2">
                                <Label htmlFor="verdict">Final Verdict</Label>
                                <Select
                                    value={formData.verdict}
                                    onValueChange={(val) => setFormData({ ...formData, verdict: val })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select verdict outcome" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="allowed">Allowed / Granted</SelectItem>
                                        <SelectItem value="dismissed">Dismissed</SelectItem>
                                        <SelectItem value="guilty">Guilty</SelectItem>
                                        <SelectItem value="not_guilty">Not Guilty / Acquitted</SelectItem>
                                        <SelectItem value="settled">Settled out of Court</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Content */}
                            <div className="grid gap-2">
                                <Label htmlFor="content">Judgment Order & Reasoning</Label>
                                <Textarea
                                    id="content"
                                    placeholder="Enter the full text of the judgment here..."
                                    className="min-h-[300px] font-mono text-sm leading-relaxed"
                                    value={formData.content}
                                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                                />
                            </div>

                            {error && (
                                <Alert variant="destructive">
                                    <AlertCircle className="h-4 w-4" />
                                    <AlertTitle>Error</AlertTitle>
                                    <AlertDescription>{error}</AlertDescription>
                                </Alert>
                            )}

                            {success && (
                                <Alert className="border-emerald-500/50 text-emerald-500 bg-emerald-500/10">
                                    <CheckCircle className="h-4 w-4" />
                                    <AlertTitle>Success</AlertTitle>
                                    <AlertDescription>Judgment recorded. Case marked as Closed.</AlertDescription>
                                </Alert>
                            )}

                            <div className="flex justify-end gap-4">
                                <Button variant="outline" type="button" onClick={() => router.back()}>Cancel</Button>
                                <Button type="submit" disabled={saving}>
                                    {saving ? "Submitting..." : <><Save className="mr-2 h-4 w-4" /> Submit Judgment</>}
                                </Button>
                            </div>

                        </form>
                    </CardContent>
                </Card>
            </motion.div>
        </div>
    )
}
