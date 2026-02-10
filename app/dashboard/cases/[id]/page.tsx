"use client"

import { useEffect, useRef, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { motion } from "framer-motion"
import {
    ArrowLeft,
    Calendar,
    FileText,
    Gavel,
    Scale,
    Clock,
    AlertCircle,
    User,
    Upload,
    CalendarDays,
    CheckCircle2,
    ShieldCheck
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { getCaseDetails, getJudgesWithMetrics } from "@/lib/case-service"
import { rankJudges } from "@/lib/judge-matching"
import { supabase } from "@/lib/supabase/client"
import { getCurrentUserProfile } from "@/lib/user-service"
import {
    buildDocumentPayload,
    getOrCreateLocalKeyPair,
    hashPayload,
    importPrivateKey,
    importPublicKey,
    signHash,
    SIGN_ALGORITHM_LABEL,
    verifyHashSignature
} from "@/lib/signature-service"
import { toast } from "@/hooks/use-toast"

function buildFeaturePayload(caseData: any) {
    const text = `${caseData?.title || ""} ${caseData?.description || ""}`.trim()
    const wordCount = text ? text.split(/\s+/).length : 0
    const paragraphCount = caseData?.description ? caseData.description.split(/\n+/).filter(Boolean).length : 1
    const citationCount = (caseData?.description?.match(/\b\d+\s+U\.S\.\b/g) || []).length
    const adjournmentsCount = (caseData?.hearings || []).filter((h: any) =>
        String(h.status || "").toLowerCase().includes("adjourn")
    ).length

    return {
        case_type: caseData?.case_type || "civil",
        citation_count: citationCount,
        word_count: wordCount,
        paragraph_count: paragraphCount,
        complexity_score: caseData?.complexity_score || 5,
        adjournments_count: adjournmentsCount,
    }
}

export default function CaseDetailsPage() {
    const router = useRouter()
    const params = useParams()
    const caseId = params.id as string

    const [loading, setLoading] = useState(true)
    const [caseData, setCaseData] = useState<any>(null)
    const [error, setError] = useState<string | null>(null)
    const [activeTab, setActiveTab] = useState<'overview' | 'hearings' | 'documents'>('overview')
    const [mlLoading, setMlLoading] = useState(false)
    const [mlError, setMlError] = useState<string | null>(null)
    const [mlPredictions, setMlPredictions] = useState<{ duration?: number; hearings?: number } | null>(null)
    const [judgeRanks, setJudgeRanks] = useState<any[] | null>(null)
    const [judgeError, setJudgeError] = useState<string | null>(null)
    const [outcomePreds, setOutcomePreds] = useState<any | null>(null)
    const [outcomeError, setOutcomeError] = useState<string | null>(null)
    const [profile, setProfile] = useState<any>(null)
    const [documentSignatures, setDocumentSignatures] = useState<Record<string, any[]>>({})
    const [documentVersions, setDocumentVersions] = useState<Record<string, any[]>>({})
    const [uploadingDoc, setUploadingDoc] = useState(false)
    const [uploadError, setUploadError] = useState<string | null>(null)
    const fileInputRef = useRef<HTMLInputElement | null>(null)

    const sharedDocs = [
        { name: "Sample Court Document", url: "/docs/sample_document.pdf", type: "application/pdf" },
        { name: "Sample Court Order", url: "/docs/sample_order.pdf", type: "application/pdf" }
    ]

    const ensureDocumentRecord = async (doc: { name: string; url: string; type: string }) => {
        if (!caseData || !profile) throw new Error("Missing case context.")
        const { data: existing } = await supabase
            .from("documents")
            .select("*")
            .eq("case_id", caseData.id)
            .eq("file_url", doc.url)
            .limit(1)
            .maybeSingle()

        if (existing) return existing

        const { data: created, error } = await supabase
            .from("documents")
            .insert({
                case_id: caseData.id,
                uploader_id: profile.id,
                file_name: doc.name,
                file_url: doc.url,
                file_type: doc.type,
                document_category: "order",
            })
            .select()
            .single()

        if (error) throw error
        setCaseData((prev: any) => ({
            ...prev,
            documents: [...(prev?.documents || []), created],
        }))
        return created
    }

    useEffect(() => {
        const fetchDetails = async () => {
            try {
                const data = await getCaseDetails(caseId)
                setCaseData(data)
            } catch (err: any) {
                console.error(err)
                setError(err.message || "Failed to load case details")
            } finally {
                setLoading(false)
            }
        }
        if (caseId) fetchDetails()
    }, [caseId])

    useEffect(() => {
        const loadProfile = async () => {
            try {
                const data = await getCurrentUserProfile()
                setProfile(data)
            } catch (err) {
                console.error(err)
            }
        }
        loadProfile()
    }, [])

    useEffect(() => {
        const runPredictions = async () => {
            if (!caseData) return
            setMlLoading(true)
            setMlError(null)

            const featurePayload = buildFeaturePayload(caseData)

            try {
                const [durationRes, hearingsRes] = await Promise.all([
                    fetch("/api/ml/predict", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ target: "hearing_duration_minutes", ...featurePayload }),
                    }),
                    fetch("/api/ml/predict", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ target: "num_hearings", ...featurePayload }),
                    }),
                ])

                const durationJson = await durationRes.json()
                const hearingsJson = await hearingsRes.json()

                if (!durationRes.ok) throw new Error(durationJson?.error || "Duration prediction failed")
                if (!hearingsRes.ok) throw new Error(hearingsJson?.error || "Hearings prediction failed")

                setMlPredictions({
                    duration: Number(durationJson.prediction),
                    hearings: Number(hearingsJson.prediction),
                })
            } catch (err: any) {
                console.error(err)
                setMlError(err.message || "ML inference failed")
            } finally {
                setMlLoading(false)
            }
        }

        runPredictions()
    }, [caseData])

    useEffect(() => {
        const fetchJudgeRanks = async () => {
            if (!caseData) return
            setJudgeError(null)
            try {
                const judges = await getJudgesWithMetrics()
                const ranked = rankJudges(
                    {
                        id: caseData.id,
                        case_type: caseData.case_type || "civil",
                        complexity_score: caseData.complexity_score || 5,
                        court_id: caseData.court_id,
                    },
                    judges as any
                )
                setJudgeRanks(ranked.slice(0, 5))
            } catch (err: any) {
                console.error(err)
                setJudgeError(err.message || "Failed to rank judges")
            }
        }

        fetchJudgeRanks()
    }, [caseData])

    useEffect(() => {
        const fetchOutcomes = async () => {
            if (!caseData) return
            setOutcomeError(null)
            const featurePayload = buildFeaturePayload(caseData)
            try {
                const res = await fetch("/api/ml/outcomes", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(featurePayload),
                })
                const json = await res.json()
                if (!res.ok) throw new Error(json?.error || "Outcome prediction failed")
                setOutcomePreds(json)
            } catch (err: any) {
                console.error(err)
                setOutcomeError(err.message || "Outcome inference failed")
            }
        }

        fetchOutcomes()
    }, [caseData])

    useEffect(() => {
        const loadSignatures = async () => {
            if (!caseData?.documents || caseData.documents.length === 0) return
            const docIds = caseData.documents.map((d: any) => d.id)
            try {
                const [sigRes, verRes] = await Promise.all([
                    supabase
                        .from("document_signatures")
                        .select(`
                            id,
                            document_id,
                            signer_id,
                            payload_hash,
                            signature,
                            algorithm,
                            signed_at,
                            signer:users (full_name, signing_public_key)
                        `)
                        .in("document_id", docIds)
                        .order("signed_at", { ascending: false }),
                    supabase
                        .from("document_versions")
                        .select("id, document_id, version_number, content_hash, previous_hash, created_at")
                        .in("document_id", docIds)
                        .order("version_number", { ascending: false })
                ])

                const sigMap: Record<string, any[]> = {}
                ;(sigRes.data || []).forEach((s: any) => {
                    if (!sigMap[s.document_id]) sigMap[s.document_id] = []
                    sigMap[s.document_id].push(s)
                })
                setDocumentSignatures(sigMap)

                const verMap: Record<string, any[]> = {}
                ;(verRes.data || []).forEach((v: any) => {
                    if (!verMap[v.document_id]) verMap[v.document_id] = []
                    verMap[v.document_id].push(v)
                })
                setDocumentVersions(verMap)
            } catch (err) {
                console.error(err)
            }
        }
        loadSignatures()
    }, [caseData])

    if (loading) {
        return (
            <div className="flex h-96 items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="h-8 w-8 animate-spin rounded-full border-t-2 border-primary"></div>
                    <p className="font-mono text-sm tracking-widest animate-pulse">LOADING CASE DATA...</p>
                </div>
            </div>
        )
    }

    if (error || !caseData) {
        return (
            <div className="p-12 text-center">
                <Alert variant="destructive" className="max-w-md mx-auto">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{error || "Case not found"}</AlertDescription>
                </Alert>
                <Button variant="ghost" onClick={() => router.back()} className="mt-4">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Registry
                </Button>
            </div>
        )
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case "open": return "bg-emerald-500/10 text-emerald-500 border-emerald-500/20";
            case "closed": return "bg-slate-500/10 text-slate-500 border-slate-500/20";
            case "pending": return "bg-amber-500/10 text-amber-500 border-amber-500/20";
            default: return "bg-primary/10 text-primary border-primary/20";
        }
    }

    const featurePayload = buildFeaturePayload(caseData)

    const canSign = profile?.role === "judge" || profile?.role === "admin"

    const handleSignDocument = async (doc: any) => {
        try {
            if (!profile) {
                toast({ title: "Sign-in required", description: "Please sign in to sign documents.", variant: "destructive" })
                return
            }
            if (!canSign) {
                toast({ title: "Not authorized", description: "Only judges or admins can sign documents.", variant: "destructive" })
                return
            }

            const keys = await getOrCreateLocalKeyPair()
            const privateKey = await importPrivateKey(keys.privateKeyJwk)

            if (!profile.signing_public_key) {
                await supabase
                    .from("users")
                    .update({ signing_public_key: JSON.stringify(keys.publicKeyJwk), signing_key_alg: SIGN_ALGORITHM_LABEL })
                    .eq("id", profile.id)
            }

            const payload = buildDocumentPayload(doc)
            const payloadHash = await hashPayload(payload)
            const signature = await signHash(payloadHash, privateKey)

            const { data: latestVersion } = await supabase
                .from("document_versions")
                .select("version_number, content_hash")
                .eq("document_id", doc.id)
                .order("version_number", { ascending: false })
                .limit(1)
                .maybeSingle()

            const nextVersion = (latestVersion?.version_number || 0) + 1
            const previousHash = latestVersion?.content_hash || null

            await supabase.from("document_versions").insert({
                document_id: doc.id,
                version_number: nextVersion,
                content_hash: payloadHash,
                previous_hash: previousHash
            })

            const { error } = await supabase.from("document_signatures").insert({
                document_id: doc.id,
                signer_id: profile.id,
                payload_hash: payloadHash,
                signature,
                algorithm: SIGN_ALGORITHM_LABEL
            })

            if (error) throw error

            toast({ title: "Document signed", description: "Signature stored and hash chain extended." })

            const updated = await supabase
                .from("document_signatures")
                .select(`
                    id,
                    document_id,
                    signer_id,
                    payload_hash,
                    signature,
                    algorithm,
                    signed_at,
                    signer:users (full_name, signing_public_key)
                `)
                .eq("document_id", doc.id)
                .order("signed_at", { ascending: false })

            const sigMap = { ...documentSignatures }
            sigMap[doc.id] = updated.data || []
            setDocumentSignatures(sigMap)
        } catch (err: any) {
            console.error(err)
            toast({ title: "Signing failed", description: err.message || "Unable to sign document.", variant: "destructive" })
        }
    }

    const handleVerifyDocument = async (doc: any) => {
        try {
            const signatures = documentSignatures[doc.id] || []
            const latest = signatures[0]
            if (!latest) {
                toast({ title: "No signature", description: "This document has no recorded signatures." })
                return
            }

            const signerKeyRaw = latest.signer?.signing_public_key
            if (!signerKeyRaw) {
                toast({ title: "Missing public key", description: "Signer public key not found." })
                return
            }

            const signerKeyJwk = JSON.parse(signerKeyRaw)
            const publicKey = await importPublicKey(signerKeyJwk)
            const payloadHash = await hashPayload(buildDocumentPayload(doc))
            const ok = await verifyHashSignature(payloadHash, latest.signature, publicKey)

            toast({
                title: ok ? "Signature valid" : "Signature invalid",
                description: ok ? "Document hash matches signature." : "Signature mismatch detected.",
                variant: ok ? "default" : "destructive"
            })
        } catch (err: any) {
            console.error(err)
            toast({ title: "Verification failed", description: err.message || "Unable to verify signature.", variant: "destructive" })
        }
    }

    const handleUnsignDocument = async (doc: any) => {
        try {
            if (!profile) {
                toast({ title: "Sign-in required", description: "Please sign in to modify signatures.", variant: "destructive" })
                return
            }
            if (!canSign) {
                toast({ title: "Not authorized", description: "Only judges or admins can remove signatures.", variant: "destructive" })
                return
            }

            const signatures = documentSignatures[doc.id] || []
            const latest = signatures[0]
            if (!latest) {
                toast({ title: "No signature found", description: "This document has no signatures to remove." })
                return
            }

            const { error: sigError } = await supabase
                .from("document_signatures")
                .delete()
                .eq("id", latest.id)
            if (sigError) throw sigError

            const { data: latestVersion } = await supabase
                .from("document_versions")
                .select("id")
                .eq("document_id", doc.id)
                .order("version_number", { ascending: false })
                .limit(1)
                .maybeSingle()

            if (latestVersion?.id) {
                await supabase
                    .from("document_versions")
                    .delete()
                    .eq("id", latestVersion.id)
            }

            const updated = await supabase
                .from("document_signatures")
                .select(`
                    id,
                    document_id,
                    signer_id,
                    payload_hash,
                    signature,
                    algorithm,
                    signed_at,
                    signer:users (full_name, signing_public_key)
                `)
                .eq("document_id", doc.id)
                .order("signed_at", { ascending: false })

            const sigMap = { ...documentSignatures }
            sigMap[doc.id] = updated.data || []
            setDocumentSignatures(sigMap)

            toast({ title: "Signature removed", description: "Latest signature has been removed." })
        } catch (err: any) {
            console.error(err)
            toast({ title: "Unsign failed", description: err.message || "Unable to remove signature.", variant: "destructive" })
        }
    }

    const handleSignSharedDoc = async (doc: { name: string; url: string; type: string }) => {
        try {
            const record = await ensureDocumentRecord(doc)
            await handleSignDocument(record)
        } catch (err: any) {
            console.error(err)
            setUploadError(err.message || "Unable to prepare shared document.")
            toast({ title: "Sign failed", description: err.message || "Unable to sign shared document.", variant: "destructive" })
        }
    }

    const handleVerifySharedDoc = async (doc: { name: string; url: string; type: string }) => {
        try {
            const record = await ensureDocumentRecord(doc)
            await handleVerifyDocument(record)
        } catch (err: any) {
            console.error(err)
            setUploadError(err.message || "Unable to verify shared document.")
            toast({ title: "Verify failed", description: err.message || "Unable to verify shared document.", variant: "destructive" })
        }
    }

    const handleUnsignSharedDoc = async (doc: { name: string; url: string; type: string }) => {
        try {
            const record = await ensureDocumentRecord(doc)
            await handleUnsignDocument(record)
        } catch (err: any) {
            console.error(err)
            setUploadError(err.message || "Unable to unsign shared document.")
            toast({ title: "Unsign failed", description: err.message || "Unable to unsign shared document.", variant: "destructive" })
        }
    }

    const getSharedDocRecordId = (url: string) => {
        return (caseData?.documents || []).find((d: any) => d.file_url === url)?.id || null
    }

    const handlePickDocument = () => {
        fileInputRef.current?.click()
    }

    const handleUploadDocument = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        if (!file || !caseData || !profile) return
        setUploadingDoc(true)
        setUploadError(null)
        try {
            const fileExt = file.name.split(".").pop() || "pdf"
            const filePath = `${caseData.id}/${Date.now()}_${file.name.replace(/\s+/g, "_")}`

            const { error: uploadError } = await supabase
                .storage
                .from("case-documents")
                .upload(filePath, file, { cacheControl: "3600", upsert: false })

            if (uploadError) throw uploadError

            const { data: publicUrl } = supabase
                .storage
                .from("case-documents")
                .getPublicUrl(filePath)

            const { data: newDoc, error } = await supabase
                .from("documents")
                .insert({
                    case_id: caseData.id,
                    uploader_id: profile.id,
                    file_name: file.name,
                    file_url: publicUrl.publicUrl,
                    file_type: file.type || `application/${fileExt}`,
                    document_category: "evidence",
                })
                .select()
                .single()

            if (error) throw error

            setCaseData((prev: any) => ({
                ...prev,
                documents: [...(prev?.documents || []), newDoc],
            }))

            toast({ title: "Document uploaded", description: "File added to case documents." })
        } catch (err: any) {
            console.error(err)
            setUploadError(err.message || "Unable to upload document.")
            toast({ title: "Upload failed", description: err.message || "Unable to upload document.", variant: "destructive" })
        } finally {
            setUploadingDoc(false)
            if (fileInputRef.current) fileInputRef.current.value = ""
        }
    }

    return (
        <div className="space-y-8 p-8 md:p-12 max-w-7xl mx-auto">

            {/* Header */}
            <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
                <div className="space-y-2">
                    <div className="flex items-center gap-3">
                        <Button variant="ghost" size="sm" className="pl-0 -ml-2 text-muted-foreground hover:text-foreground" onClick={() => router.back()}>
                            <ArrowLeft className="mr-1 h-4 w-4" /> Back
                        </Button>
                        <Badge className={`uppercase font-mono tracking-widest ${getStatusColor(caseData.status)}`}>
                            {caseData.status}
                        </Badge>
                        <Badge variant="outline" className="font-mono text-xs">
                            {caseData.complexity_score}/10 Complexity
                        </Badge>
                    </div>
                    <h1 className="text-3xl md:text-4xl font-light tracking-tight text-foreground">
                        {caseData.case_number}
                    </h1>
                    <h2 className="text-xl font-medium text-muted-foreground">
                        {caseData.title}
                    </h2>
                </div>

                <div className="flex items-center gap-3">
                    {/* Actions */}
                    <Button variant="outline" onClick={() => router.push(`/dashboard/schedule?case_id=${caseId}`)}>
                        <CalendarDays className="mr-2 h-4 w-4" /> Schedule Hearing
                    </Button>
                    <input
                        ref={fileInputRef}
                        type="file"
                        className="hidden"
                        onChange={handleUploadDocument}
                    />
                    <Button onClick={handlePickDocument} disabled={uploadingDoc}>
                        <Upload className="mr-2 h-4 w-4" /> Add Document
                    </Button>
                </div>
            </div>
            {uploadError && (
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Document Upload Failed</AlertTitle>
                    <AlertDescription>{uploadError}</AlertDescription>
                </Alert>
            )}

            {/* Navigation Tabs */}
            <div className="flex border-b border-border/40">
                <TabButton
                    active={activeTab === 'overview'}
                    onClick={() => setActiveTab('overview')}
                    icon={FileText}
                    label="Overview"
                />
                <TabButton
                    active={activeTab === 'hearings'}
                    onClick={() => setActiveTab('hearings')}
                    icon={Gavel}
                    label={`Hearings (${caseData.hearings?.length || 0})`}
                />
                <TabButton
                    active={activeTab === 'documents'}
                    onClick={() => setActiveTab('documents')}
                    icon={Scale}
                    label={`Documents (${caseData.documents?.length || 0})`}
                />
            </div>

            {/* Content Area */}
            <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
            >
                {activeTab === 'overview' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Main Details */}
                        <div className="md:col-span-2 space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-sm font-mono tracking-widest uppercase text-muted-foreground">Description</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="leading-relaxed text-sm md:text-base">
                                        {caseData.description || "No description provided."}
                                    </p>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-sm font-mono tracking-widest uppercase text-muted-foreground">Case Metadata</CardTitle>
                                </CardHeader>
                                <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                    <div>
                                        <p className="text-xs font-mono tracking-widest text-muted-foreground">Urgency</p>
                                        <p className="font-medium">{caseData.urgency || "regular"}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-mono tracking-widest text-muted-foreground">Public Interest</p>
                                        <p className="font-medium">{caseData.public_interest_score ?? 0}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-mono tracking-widest text-muted-foreground">Required Hearing</p>
                                        <p className="font-medium">{caseData.required_hearing_minutes ?? 60} mins</p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-mono tracking-widest text-muted-foreground">Current Stage</p>
                                        <p className="font-medium">{caseData.current_stage || "filed"}</p>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-sm font-mono tracking-widest uppercase text-muted-foreground">Jurisdiction</CardTitle>
                                </CardHeader>
                                <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                    <div>
                                        <p className="text-xs font-mono tracking-widest text-muted-foreground">Division</p>
                                        <p className="font-medium">{caseData.jurisdictions?.division || caseData.case_type || "Unknown"}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-mono tracking-widest text-muted-foreground">Territory</p>
                                        <p className="font-medium">{caseData.jurisdictions?.territory || "Not set"}</p>
                                    </div>
                                    <div className="sm:col-span-2">
                                        <p className="text-xs font-mono tracking-widest text-muted-foreground">Jurisdiction Name</p>
                                        <p className="font-medium">{caseData.jurisdictions?.name || "Not assigned"}</p>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-sm font-mono tracking-widest uppercase text-muted-foreground">Status History</CardTitle>
                                    <CardDescription>Filed → Admitted → Listed → Hearing → Reserved → Judgment → Archived</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-3 text-sm">
                                    {caseData.case_status_history && caseData.case_status_history.length > 0 ? (
                                        caseData.case_status_history.map((h: any) => (
                                            <div key={h.id} className="border border-border/50 rounded-md p-3">
                                                <p className="font-medium uppercase text-xs tracking-widest">{h.stage}</p>
                                                <p className="text-xs text-muted-foreground">{new Date(h.changed_at).toLocaleString()}</p>
                                                {h.status_note && <p className="text-xs text-muted-foreground mt-1">{h.status_note}</p>}
                                            </div>
                                        ))
                                    ) : (
                                        <p className="text-sm text-muted-foreground">No status history recorded.</p>
                                    )}
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-sm font-mono tracking-widest uppercase text-muted-foreground">Connected Cases</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3 text-sm">
                                    {caseData.case_links && caseData.case_links.length > 0 ? (
                                        caseData.case_links.map((l: any) => (
                                            <div key={l.id} className="border border-border/50 rounded-md p-3">
                                                <p className="font-medium">Related Case ID: {l.related_case_id}</p>
                                                <p className="text-xs text-muted-foreground">{l.link_type || "related"}</p>
                                            </div>
                                        ))
                                    ) : (
                                        <p className="text-sm text-muted-foreground">No connected cases.</p>
                                    )}
                                </CardContent>
                            </Card>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-sm font-mono tracking-widest uppercase text-muted-foreground">Parties</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-3 text-sm">
                                        {caseData.case_parties && caseData.case_parties.length > 0 ? (
                                            caseData.case_parties.map((p: any) => (
                                                <div key={p.id} className="border border-border/50 rounded-md p-3">
                                                    <p className="font-medium">{p.parties?.full_name || "Unknown Party"}</p>
                                                    <p className="text-xs text-muted-foreground">{p.parties?.party_type || p.role}</p>
                                                </div>
                                            ))
                                        ) : (
                                            <p className="text-sm text-muted-foreground">No parties assigned.</p>
                                        )}
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-sm font-mono tracking-widest uppercase text-muted-foreground">Lawyers</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-3 text-sm">
                                        {caseData.case_lawyers && caseData.case_lawyers.length > 0 ? (
                                            caseData.case_lawyers.map((l: any) => (
                                                <div key={l.id} className="border border-border/50 rounded-md p-3">
                                                    <p className="font-medium">{l.lawyers?.full_name || "Unknown Lawyer"}</p>
                                                    <p className="text-xs text-muted-foreground">{l.lawyers?.law_firms?.name || "No Firm"}</p>
                                                    <p className="text-xs text-muted-foreground">Role: {l.role || "counsel"}</p>
                                                    <div className="mt-2 text-xs text-muted-foreground">
                                                        <p>Conflicts: {l.lawyers?.lawyer_conflicts?.length || 0}</p>
                                                        <p>Unavailable slots: {l.lawyers?.lawyer_unavailability?.length || 0}</p>
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <p className="text-sm text-muted-foreground">No lawyers assigned.</p>
                                        )}
                                    </CardContent>
                                </Card>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-sm font-mono tracking-widest uppercase text-muted-foreground">Transfers</CardTitle>
                                        <CardDescription>Cross-court movement history</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-3 text-sm">
                                        {caseData.case_transfers && caseData.case_transfers.length > 0 ? (
                                            caseData.case_transfers.map((t: any) => (
                                                <div key={t.id} className="border border-border/50 rounded-md p-3">
                                                    <p className="font-medium">{t.from_court?.name || "Unknown"} → {t.to_court?.name || "Unknown"}</p>
                                                    <p className="text-xs text-muted-foreground">{new Date(t.transferred_at).toLocaleString()}</p>
                                                    <p className="text-xs text-muted-foreground mt-1">{t.reason || "No reason recorded"}</p>
                                                </div>
                                            ))
                                        ) : (
                                            <p className="text-sm text-muted-foreground">No transfers recorded.</p>
                                        )}
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-sm font-mono tracking-widest uppercase text-muted-foreground">Appeals</CardTitle>
                                        <CardDescription>Appellate tracking</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-3 text-sm">
                                        {caseData.case_appeals && caseData.case_appeals.length > 0 ? (
                                            caseData.case_appeals.map((a: any) => (
                                                <div key={a.id} className="border border-border/50 rounded-md p-3">
                                                    <p className="font-medium">{a.appellate_court?.name || "Unknown Court"}</p>
                                                    <p className="text-xs text-muted-foreground">Status: {a.status || "filed"}</p>
                                                    <p className="text-xs text-muted-foreground">{new Date(a.filed_at).toLocaleString()}</p>
                                                </div>
                                            ))
                                        ) : (
                                            <p className="text-sm text-muted-foreground">No appeals filed.</p>
                                        )}
                                    </CardContent>
                                </Card>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <InfoCard icon={User} label="Presiding Judge" value={caseData.assigned_judge?.full_name || "Unassigned"} />
                                <InfoCard icon={Scale} label="Court" value={caseData.courts?.name || "Unknown Court"} />
                                <InfoCard icon={Calendar} label="Filing Date" value={new Date(caseData.filing_date).toLocaleDateString()} />
                                <InfoCard icon={Clock} label="Priority Level" value={`${caseData.priority_level} - ${getPrioLabel(caseData.priority_level)}`} />
                            </div>

                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-sm font-mono tracking-widest uppercase text-muted-foreground">Adjournments</CardTitle>
                                    <CardDescription>Adjournment tracking and reasons</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-3 text-sm">
                                    {caseData.adjournments && caseData.adjournments.length > 0 ? (
                                        caseData.adjournments.map((a: any) => (
                                            <div key={a.id} className="border border-border/50 rounded-md p-3">
                                                <p className="font-medium">{a.reason}</p>
                                                <p className="text-xs text-muted-foreground">{new Date(a.requested_at).toLocaleString()}</p>
                                            </div>
                                        ))
                                    ) : (
                                        <p className="text-sm text-muted-foreground">No adjournments recorded.</p>
                                    )}
                                </CardContent>
                            </Card>
                        </div>

                        {/* Recent Activity / Sidebar */}
                        <div className="space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-sm font-mono tracking-widest uppercase">Estimated Duration</CardTitle>
                                    <CardDescription>Local ML inference (synthetic MVP)</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4 text-sm">
                                    {mlError && (
                                        <Alert variant="destructive">
                                            <AlertCircle className="h-4 w-4" />
                                            <AlertTitle>Prediction Error</AlertTitle>
                                            <AlertDescription>{mlError}</AlertDescription>
                                        </Alert>
                                    )}
                                    {!mlError && mlLoading && (
                                        <div className="flex items-center gap-2 text-muted-foreground">
                                            <div className="h-4 w-4 animate-spin rounded-full border-t-2 border-primary"></div>
                                            <span>Running predictions...</span>
                                        </div>
                                    )}
                                    {!mlError && !mlLoading && mlPredictions && (
                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between">
                                                <span className="text-muted-foreground">Estimated hearing time</span>
                                                <span className="font-mono font-medium">{mlPredictions.duration?.toFixed(1)} mins</span>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span className="text-muted-foreground">Estimated hearings</span>
                                                <span className="font-mono font-medium">{mlPredictions.hearings?.toFixed(1)}</span>
                                            </div>
                                            <div className="pt-3 border-t border-border/50">
                                                <p className="text-xs font-mono tracking-widest text-muted-foreground mb-2">FEATURES USED</p>
                                                <ul className="text-xs text-muted-foreground space-y-1">
                                                    <li>case_type: {caseData.case_type || "civil"}</li>
                                                    <li>complexity_score: {featurePayload.complexity_score}</li>
                                                    <li>word_count: {featurePayload.word_count}</li>
                                                    <li>paragraph_count: {featurePayload.paragraph_count}</li>
                                                    <li>citation_count: {featurePayload.citation_count}</li>
                                                    <li>adjournments_count: {featurePayload.adjournments_count}</li>
                                                </ul>
                                            </div>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-sm font-mono tracking-widest uppercase">Outcome Signals</CardTitle>
                                    <CardDescription>Synthetic probabilities for demo</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-3 text-sm">
                                    {outcomeError && (
                                        <Alert variant="destructive">
                                            <AlertCircle className="h-4 w-4" />
                                            <AlertTitle>Prediction Error</AlertTitle>
                                            <AlertDescription>{outcomeError}</AlertDescription>
                                        </Alert>
                                    )}
                                    {!outcomeError && outcomePreds && (
                                        <div className="space-y-2">
                                            <div className="flex items-center justify-between">
                                                <span className="text-muted-foreground">Settlement probability</span>
                                                <span className="font-mono">{(outcomePreds.settlement_probability * 100).toFixed(1)}%</span>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span className="text-muted-foreground">Plaintiff win probability</span>
                                                <span className="font-mono">{(outcomePreds.plaintiff_win_probability * 100).toFixed(1)}%</span>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span className="text-muted-foreground">Appeal likelihood</span>
                                                <span className="font-mono">{(outcomePreds.appeal_probability * 100).toFixed(1)}%</span>
                                            </div>
                                            {outcomePreds.settlement_probability >= 0.7 && (
                                                <div className="mt-2 rounded-md bg-emerald-500/10 text-emerald-600 text-xs p-2">
                                                    Suggested: Recommend mediation (high settlement probability).
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-sm font-mono tracking-widest uppercase">Judge Match (ML)</CardTitle>
                                    <CardDescription>Ranked by expertise, disposal rate, and workload</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4 text-sm">
                                    {judgeError && (
                                        <Alert variant="destructive">
                                            <AlertCircle className="h-4 w-4" />
                                            <AlertTitle>Ranking Error</AlertTitle>
                                            <AlertDescription>{judgeError}</AlertDescription>
                                        </Alert>
                                    )}
                                    {!judgeError && (!judgeRanks || judgeRanks.length === 0) && (
                                        <p className="text-sm text-muted-foreground">No judge rankings available.</p>
                                    )}
                                    {!judgeError && judgeRanks && judgeRanks.length > 0 && (
                                        <div className="space-y-3">
                                            {judgeRanks.map((j, i) => (
                                                <div key={j.judge_id} className="border border-border/50 rounded-lg p-3">
                                                    <div className="flex items-center justify-between">
                                                        <div>
                                                            <p className="font-medium">{j.judge_name}</p>
                                                            <p className="text-xs text-muted-foreground">Score {j.score}</p>
                                                        </div>
                                                        <Badge variant={i === 0 ? "default" : "secondary"} className="text-[10px] uppercase tracking-widest">
                                                            {i === 0 ? "Top Match" : `Rank ${i + 1}`}
                                                        </Badge>
                                                    </div>
                                                    <div className="mt-2 text-xs text-muted-foreground">
                                                        <p>Specialization similarity: {j.factors.specialization_similarity}</p>
                                                        <p>Disposal rate: {j.factors.disposal_rate}</p>
                                                        <p>Complexity fit: {j.factors.complexity_fit}</p>
                                                        <p>Workload penalty: {j.factors.workload_penalty}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                            <Card className="bg-muted/30 border-dashed">
                                <CardHeader>
                                    <CardTitle className="text-sm font-mono tracking-widest uppercase">Next Steps</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="flex items-start gap-3 text-sm">
                                        <div className="mt-0.5 h-2 w-2 rounded-full bg-amber-400" />
                                        <p>Review filed documents for completeness.</p>
                                    </div>
                                    <div className="flex items-start gap-3 text-sm">
                                        <div className="mt-0.5 h-2 w-2 rounded-full bg-blue-400" />
                                        <p>Assign hearing date based on judge availability.</p>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                )}

                {activeTab === 'hearings' && (
                    <div className="space-y-4">
                        {caseData.hearings && caseData.hearings.length > 0 ? (
                            caseData.hearings.map((h: any) => (
                                <Card key={h.id}>
                                    <CardContent className="p-6 flex items-center justify-between">
                                        <div className="flex items-center gap-4">
                                            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                                                <Gavel className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <p className="font-medium">{h.hearing_type}</p>
                                                <p className="text-sm text-muted-foreground">
                                                    {new Date(h.scheduled_start).toLocaleString()} • {h.courtroom || "TBD"}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <Badge variant={h.status === 'completed' ? 'secondary' : 'default'}>
                                                {h.status}
                                            </Badge>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))
                        ) : (
                            <div className="text-center py-12 border border-dashed rounded-lg">
                                <Gavel className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                                <h3 className="text-lg font-medium">No Hearings Scheduled</h3>
                                <p className="text-muted-foreground mb-4">Schedule the first hearing to proceed.</p>
                                <Button onClick={() => router.push(`/dashboard/schedule?case_id=${caseId}`)}>
                                    Schedule Hearing
                                </Button>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'documents' && (
                    <div className="space-y-4">
                        {uploadError && (
                            <Alert variant="destructive">
                                <AlertCircle className="h-4 w-4" />
                                <AlertTitle>Document Upload Failed</AlertTitle>
                                <AlertDescription>{uploadError}</AlertDescription>
                            </Alert>
                        )}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-sm font-mono tracking-widest uppercase text-muted-foreground">Shared Documents (MVP)</CardTitle>
                                <CardDescription>Static documents available to all cases until uploads are enabled.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                {sharedDocs.map((doc) => (
                                    <div key={doc.url} className="flex items-center justify-between text-sm">
                                        <div className="flex items-center gap-3">
                                            <FileText className="w-4 h-4 text-muted-foreground" />
                                            <div>
                                                <p className="font-medium">{doc.name}</p>
                                                <p className="text-xs text-muted-foreground">{doc.type}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Button variant="outline" size="sm" onClick={() => handleVerifySharedDoc(doc)}>
                                                Verify
                                            </Button>
                                            {canSign && (
                                                <>
                                                    <Button size="sm" onClick={() => handleSignSharedDoc(doc)}>
                                                        Sign
                                                    </Button>
                                                    {(() => {
                                                        const recordId = getSharedDocRecordId(doc.url)
                                                        const hasSig = recordId ? (documentSignatures[recordId]?.length || 0) > 0 : false
                                                        return hasSig ? (
                                                            <Button variant="outline" size="sm" onClick={() => handleUnsignSharedDoc(doc)}>
                                                                Unsign
                                                            </Button>
                                                        ) : null
                                                    })()}
                                                </>
                                            )}
                                            <a href={doc.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline">
                                                View
                                            </a>
                                        </div>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                        {caseData.documents && caseData.documents.length > 0 ? (
                            caseData.documents.map((d: any) => (
                                <Card key={d.id}>
                                    <CardContent className="p-4 flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <FileText className="w-5 h-5 text-blue-500" />
                                            <div>
                                                <p className="text-sm font-medium">{d.file_name || d.file_url?.split('/').pop() || "Document"}</p>
                                                <p className="text-xs text-muted-foreground">Uploaded {new Date(d.created_at).toLocaleDateString()}</p>
                                                <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                                                    <ShieldCheck className="h-3 w-3" />
                                                    {documentSignatures[d.id]?.length ? (
                                                        <span>Signed · {documentSignatures[d.id].length} signatures</span>
                                                    ) : (
                                                        <span>Unsigned</span>
                                                    )}
                                                </div>
                                                {documentVersions[d.id]?.length ? (
                                                    <p className="text-[10px] text-muted-foreground mt-1">
                                                        Version {documentVersions[d.id][0].version_number} · Hash {String(documentVersions[d.id][0].content_hash).slice(0, 8)}…
                                                    </p>
                                                ) : null}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Button variant="outline" size="sm" onClick={() => handleVerifyDocument(d)}>
                                                Verify
                                            </Button>
                                            {canSign && (
                                                <>
                                                    <Button size="sm" onClick={() => handleSignDocument(d)}>
                                                        Sign
                                                    </Button>
                                                    {documentSignatures[d.id]?.length ? (
                                                        <Button variant="outline" size="sm" onClick={() => handleUnsignDocument(d)}>
                                                            Unsign
                                                        </Button>
                                                    ) : null}
                                                </>
                                            )}
                                            <a href={d.file_url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline">
                                                View
                                            </a>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))
                        ) : (
                            <div className="text-center py-12 border border-dashed rounded-lg">
                                <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                                <h3 className="text-lg font-medium">No Documents</h3>
                                <p className="text-muted-foreground">Upload evidence, motions, or orders.</p>
                            </div>
                        )}
                    </div>
                )}
            </motion.div>
        </div>
    )
}

function TabButton({ active, onClick, icon: Icon, label }: any) {
    return (
        <button
            onClick={onClick}
            className={`flex items-center gap-2 px-6 py-3 text-sm font-medium transition-colors relative ${active ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                }`}
        >
            <Icon className="w-4 h-4" />
            {label}
            {active && (
                <motion.div
                    layoutId="activeTab"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary"
                />
            )}
        </button>
    )
}

function InfoCard({ icon: Icon, label, value }: any) {
    return (
        <Card>
            <CardContent className="p-4 flex items-center gap-4">
                <div className="h-10 w-10 rounded-full bg-accent/10 flex items-center justify-center text-accent">
                    <Icon className="w-5 h-5" />
                </div>
                <div>
                    <p className="text-[10px] font-mono tracking-widest uppercase text-muted-foreground">{label}</p>
                    <p className="font-medium">{value}</p>
                </div>
            </CardContent>
        </Card>
    )
}

function getPrioLabel(level: number) {
    if (level >= 5) return 'Critical';
    if (level >= 4) return 'Urgent';
    if (level >= 3) return 'High';
    if (level >= 2) return 'Normal';
    return 'Low';
}
