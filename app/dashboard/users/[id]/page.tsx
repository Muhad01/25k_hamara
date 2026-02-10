"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { ArrowLeft, Save, AlertCircle, CheckCircle } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

import { getUserById, updateUserProfile, getAllCourts } from "@/lib/admin-service"
import { UserProfile } from "@/types/user"

export default function EditUserPage() {
    const router = useRouter()
    const params = useParams()
    const userId = params.id as string

    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [user, setUser] = useState<UserProfile | null>(null)
    const [courts, setCourts] = useState<any[]>([])

    const [error, setError] = useState<string | null>(null)
    const [success, setSuccess] = useState(false)

    const [formData, setFormData] = useState({
        full_name: "",
        role: "public",
        assigned_court_id: ""
    })

    useEffect(() => {
        const loadData = async () => {
            try {
                const [userData, courtsData] = await Promise.all([
                    getUserById(userId),
                    getAllCourts()
                ])

                setUser(userData as any)
                setCourts(courtsData || [])

                setFormData({
                    full_name: userData.full_name || "",
                    role: userData.role || "public",
                    assigned_court_id: userData.assigned_court_id || "" // Handle null
                })
            } catch (err: any) {
                setError(err.message || "Failed to load user")
            } finally {
                setLoading(false)
            }
        }
        loadData()
    }, [userId])

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault()
        setSaving(true)
        setError(null)
        setSuccess(false)

        try {
            await updateUserProfile(userId, {
                full_name: formData.full_name,
                role: formData.role as any,
                // Convert empty string back to null for database
                assigned_court_id: formData.assigned_court_id || undefined
            })

            setSuccess(true)
            // Optional: Redirect back after save
            setTimeout(() => router.push("/dashboard/users"), 1000)
        } catch (err: any) {
            console.error(err)
            setError(err.message || "Failed to update user")
        } finally {
            setSaving(false)
        }
    }

    if (loading) return <div className="p-12 text-center text-muted-foreground">Loading user details...</div>

    return (
        <div className="max-w-2xl mx-auto p-8 md:p-12">
            <Button variant="ghost" className="mb-6 pl-0" onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to Users
            </Button>

            <Card>
                <CardHeader>
                    <CardTitle>Edit User Profile</CardTitle>
                    <CardDescription>Update role, permissions, and court assignment.</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSave} className="space-y-6">

                        {/* Read Only Email */}
                        <div className="grid gap-2">
                            <Label>Email Address</Label>
                            <Input value={user?.email} disabled className="bg-muted text-muted-foreground" />
                        </div>

                        {/* Name */}
                        <div className="grid gap-2">
                            <Label htmlFor="full_name">Full Name</Label>
                            <Input
                                id="full_name"
                                value={formData.full_name}
                                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                            />
                        </div>

                        {/* Role */}
                        <div className="grid gap-2">
                            <Label htmlFor="role">User Role</Label>
                            <Select
                                value={formData.role}
                                onValueChange={(val) => setFormData({ ...formData, role: val })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select role" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="public">Public User</SelectItem>
                                    <SelectItem value="clerk">Court Clerk</SelectItem>
                                    <SelectItem value="lawyer">Lawyer</SelectItem>
                                    <SelectItem value="judge">Judge</SelectItem>
                                    <SelectItem value="admin">Administrator</SelectItem>
                                </SelectContent>
                            </Select>
                            <p className="text-[10px] text-muted-foreground">
                                Warning: Changing role affects access permissions immediately.
                            </p>
                        </div>

                        {/* Court Assignment */}
                        <div className="grid gap-2">
                            <Label htmlFor="court">Assigned Court</Label>
                            <Select
                                value={formData.assigned_court_id}
                                onValueChange={(val) => setFormData({ ...formData, assigned_court_id: val === "none" ? "" : val })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="No Court Assigned" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">No Court (Unassigned)</SelectItem>
                                    {courts.map((court) => (
                                        <SelectItem key={court.id} value={court.id}>
                                            {court.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <p className="text-[10px] text-muted-foreground">
                                Required for Judges and Clerks to manage their docket.
                            </p>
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
                                <AlertDescription>User updated successfully.</AlertDescription>
                            </Alert>
                        )}

                        <Button type="submit" className="w-full" disabled={saving}>
                            {saving ? "Saving Changes..." : <><Save className="mr-2 h-4 w-4" /> Save Changes</>}
                        </Button>

                    </form>
                </CardContent>
            </Card>
        </div>
    )
}
