"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { Search, Filter, RefreshCw, UserCheck, Shield, BookOpen, Scale, Gavel } from "lucide-react"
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
import { getAllUsers } from "@/lib/admin-service"
import { UserProfile } from "@/types/user"

export default function UsersPage() {
    const router = useRouter()
    const [users, setUsers] = useState<UserProfile[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState("")

    const fetchUsers = async () => {
        setIsLoading(true)
        try {
            const data = await getAllUsers()
            setUsers(data as any || [])
        } catch (err) {
            console.error(err)
        } finally {
            setIsLoading(false)
        }
    }

    useEffect(() => {
        fetchUsers()
    }, [])

    const filteredUsers = users.filter((u) =>
        u.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email?.toLowerCase().includes(searchTerm.toLowerCase())
    )

    const getRoleBadge = (role: string) => {
        switch (role) {
            case "admin": return <Badge className="bg-purple-500/10 text-purple-500 border-purple-500/20 hover:bg-purple-500/20"><Shield className="w-3 h-3 mr-1" /> ADMIN</Badge>
            case "judge": return <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/20 hover:bg-amber-500/20"><Gavel className="w-3 h-3 mr-1" /> JUDGE</Badge>
            case "lawyer": return <Badge className="bg-blue-500/10 text-blue-500 border-blue-500/20 hover:bg-blue-500/20"><Scale className="w-3 h-3 mr-1" /> LAWYER</Badge>
            case "clerk": return <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 hover:bg-emerald-500/20"><BookOpen className="w-3 h-3 mr-1" /> CLERK</Badge>
            default: return <Badge variant="outline" className="text-muted-foreground">PUBLIC</Badge>
        }
    }

    return (
        <div className="space-y-8 p-8 md:p-12">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-3xl font-light tracking-tight">User Management</h1>
                    <p className="text-muted-foreground mt-1 text-sm font-mono">
                        Manage system users, roles, and court assignments.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline" size="icon" onClick={fetchUsers} disabled={isLoading}>
                        <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                    </Button>
                </div>
            </div>

            <div className="flex items-center gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search by Name or Email..."
                        className="pl-9 bg-background/50 backdrop-blur-sm border-border/60"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            <Card className="border-border/60 bg-card/50 backdrop-blur-sm">
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow className="hover:bg-transparent">
                                <TableHead className="w-[250px] font-mono text-xs uppercase tracking-wider">User</TableHead>
                                <TableHead className="font-mono text-xs uppercase tracking-wider">Role</TableHead>
                                <TableHead className="font-mono text-xs uppercase tracking-wider">Assigned Court</TableHead>
                                <TableHead className="font-mono text-xs uppercase tracking-wider text-right">Joined</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                                        Loading users...
                                    </TableCell>
                                </TableRow>
                            ) : filteredUsers.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-48 text-center text-muted-foreground">
                                        No users found.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredUsers.map((u) => (
                                    <TableRow
                                        key={u.id}
                                        className="cursor-pointer hover:bg-muted/50 transition-colors"
                                        onClick={() => router.push(`/dashboard/users/${u.id}`)}
                                    >
                                        <TableCell>
                                            <div className="flex flex-col">
                                                <span className="font-medium text-foreground">{u.full_name || "Unknown"}</span>
                                                <span className="text-xs text-muted-foreground">{u.email}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {getRoleBadge(u.role)}
                                        </TableCell>
                                        <TableCell className="text-sm">
                                            {u.courts?.name ? (
                                                <span className="inline-flex items-center px-2 py-1 rounded-md bg-muted text-xs font-medium">
                                                    {u.courts.name}
                                                </span>
                                            ) : (
                                                <span className="text-muted-foreground text-xs italic">Not Assigned</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right text-xs font-mono text-muted-foreground">
                                            {new Date(u.created_at).toLocaleDateString()}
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
