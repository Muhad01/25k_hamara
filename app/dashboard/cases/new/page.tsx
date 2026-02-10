"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { useRouter } from "next/navigation"
import { ArrowLeft, CheckCircle, AlertCircle, Save } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
// We generally use radix-ui primitives or similar, but for speed using standard labels or a component if exists.
// I'll create a simple Textarea and Label component inline if standard ones aren't fully set up, or assume they exist.
import { Textarea } from "@/components/ui/textarea"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { createCase } from "@/lib/case-service"

export default function NewCasePage() {
    const router = useRouter()
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [success, setSuccess] = useState(false)

    const [formData, setFormData] = useState({
        case_number: "",
        title: "",
        description: "",
        case_type: "civil",
        priority_level: "1",
        complexity_score: "5",
        urgency: "regular",
        public_interest_score: "0",
        required_hearing_minutes: "60",
    })

    // Generate a random case number for convenience (optional)
    const generateCaseNumber = () => {
        const year = new Date().getFullYear();
        const random = Math.floor(1000 + Math.random() * 9000);
        const typeCode = formData.case_type.substring(0, 3).toUpperCase();
        setFormData(prev => ({ ...prev, case_number: `${typeCode}-${year}-${random}` }));
    }

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target
        setFormData((prev) => ({ ...prev, [name]: value }))
    }

    const handleSelectChange = (name: string, value: string) => {
        setFormData((prev) => ({ ...prev, [name]: value }))
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError(null)
        setSuccess(false)

        try {
            if (!formData.case_number || !formData.title) {
                throw new Error("Case Number and Title are required.")
            }

            await createCase({
                case_number: formData.case_number,
                title: formData.title,
                description: formData.description,
                case_type: formData.case_type as any,
                priority_level: parseInt(formData.priority_level),
                complexity_score: parseInt(formData.complexity_score),
                urgency: formData.urgency as any,
                public_interest_score: parseInt(formData.public_interest_score),
                required_hearing_minutes: parseInt(formData.required_hearing_minutes),
                status: 'open'
            })

            setSuccess(true)
            // Redirect after a short delay
            setTimeout(() => {
                router.push("/dashboard/cases")
            }, 1500)
        } catch (err: any) {
            console.error(err)
            setError(err.message || "Failed to create case")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="max-w-2xl mx-auto p-8 md:p-12">
            <Button variant="ghost" className="mb-6 pl-0 hover:bg-transparent hover:text-primary" onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Registry
            </Button>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                <Card className="border-border/60 bg-card/50 backdrop-blur-sm">
                    <CardHeader>
                        <CardTitle>File New Case</CardTitle>
                        <CardDescription>Enter the details of the new case filing.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-6">

                            {/* Case Number & Auto-Gen */}
                            <div className="grid gap-2">
                                <Label htmlFor="case_number">Case Number</Label>
                                <div className="flex gap-2">
                                    <Input
                                        id="case_number"
                                        name="case_number"
                                        placeholder="e.g. CIV-2024-1234"
                                        value={formData.case_number}
                                        onChange={handleInputChange}
                                    />
                                    <Button type="button" variant="outline" onClick={generateCaseNumber}>
                                        Auto-Gen
                                    </Button>
                                </div>
                            </div>

                            {/* Title */}
                            <div className="grid gap-2">
                                <Label htmlFor="title">Case Title</Label>
                                <Input
                                    id="title"
                                    name="title"
                                    placeholder="e.g. State vs. John Doe"
                                    value={formData.title}
                                    onChange={handleInputChange}
                                />
                            </div>

                            {/* Description */}
                            <div className="grid gap-2">
                                <Label htmlFor="description">Description & Summary</Label>
                                <Textarea
                                    id="description"
                                    name="description"
                                    placeholder="Brief summary of the case..."
                                    className="min-h-[100px]"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* Case Type */}
                                <div className="grid gap-2">
                                    <Label htmlFor="case_type">Case Type</Label>
                                    <Select
                                        value={formData.case_type}
                                        onValueChange={(val) => handleSelectChange("case_type", val)}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select type" />
                                        </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="civil">Civil</SelectItem>
                                        <SelectItem value="criminal">Criminal</SelectItem>
                                        <SelectItem value="family">Family</SelectItem>
                                        <SelectItem value="corporate">Corporate</SelectItem>
                                        <SelectItem value="labor">Labor</SelectItem>
                                        <SelectItem value="constitutional">Constitutional</SelectItem>
                                        <SelectItem value="tax">Tax</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                                {/* Priority */}
                                <div className="grid gap-2">
                                    <Label htmlFor="priority_level">Priority Level (1-5)</Label>
                                    <Select
                                        value={formData.priority_level}
                                        onValueChange={(val) => handleSelectChange("priority_level", val)}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Level" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="1">1 - Low</SelectItem>
                                            <SelectItem value="2">2 - Normal</SelectItem>
                                            <SelectItem value="3">3 - High</SelectItem>
                                            <SelectItem value="4">4 - Urgent</SelectItem>
                                            <SelectItem value="5">5 - Critical</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            {/* Complexity Score */}
                            <div className="grid gap-2">
                                <Label htmlFor="complexity_score">Complexity Score (1-10)</Label>
                                <div className="flex items-center gap-4">
                                    <Input
                                        type="range"
                                        min="1"
                                        max="10"
                                        step="1"
                                        name="complexity_score"
                                        value={formData.complexity_score}
                                        onChange={handleInputChange}
                                        className="flex-1"
                                    />
                                    <span className="font-mono text-lg">{formData.complexity_score}</span>
                                </div>
                                <p className="text-[10px] text-muted-foreground">
                                    Higher score indicates more witnesses, documents, and longer hearings.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="urgency">Urgency</Label>
                                    <Select
                                        value={formData.urgency}
                                        onValueChange={(val) => handleSelectChange("urgency", val)}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select urgency" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="habeas">Habeas Corpus</SelectItem>
                                            <SelectItem value="bail">Bail</SelectItem>
                                            <SelectItem value="injunction">Injunction</SelectItem>
                                            <SelectItem value="regular">Regular</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="public_interest_score">Public Interest Score (0-10)</Label>
                                    <Input
                                        id="public_interest_score"
                                        name="public_interest_score"
                                        type="number"
                                        min="0"
                                        max="10"
                                        value={formData.public_interest_score}
                                        onChange={handleInputChange}
                                    />
                                </div>
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="required_hearing_minutes">Required Hearing Minutes</Label>
                                <Input
                                    id="required_hearing_minutes"
                                    name="required_hearing_minutes"
                                    type="number"
                                    min="15"
                                    max="480"
                                    value={formData.required_hearing_minutes}
                                    onChange={handleInputChange}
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
                                    <AlertDescription>Case filed successfully. Redirecting...</AlertDescription>
                                </Alert>
                            )}

                            <Button type="submit" className="w-full" disabled={loading}>
                                {loading ? "Filing Case..." : (
                                    <>
                                        <Save className="mr-2 h-4 w-4" /> File Case
                                    </>
                                )}
                            </Button>

                        </form>
                    </CardContent>
                </Card>
            </motion.div>
        </div>
    )
}
