"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
    LayoutDashboard,
    FileText,
    CalendarDays,
    AlertTriangle,
    ShieldCheck,
    Users,
    BarChart3,
    KeyRound,
    LogOut,
    ChevronLeft,
    ChevronRight,
} from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { ThemeToggle } from "@/components/theme-toggle"
import { supabase } from "@/lib/supabase/client"
import { getCurrentUserProfile } from "@/lib/user-service"

const menuItems = [
    {
        label: "Overview",
        icon: LayoutDashboard,
        href: "/dashboard",
    },
    {
        label: "Docket",
        icon: FileText,
        href: "/dashboard/docket",
    },
    {
        label: "Scheduling",
        icon: CalendarDays,
        href: "/dashboard/schedule",
    },
    {
        label: "Conflicts",
        icon: AlertTriangle,
        href: "/dashboard/conflicts",
    },
    {
        label: "Transparency",
        icon: ShieldCheck,
        href: "/dashboard/transparency",
    },
    {
        label: "Analytics",
        icon: BarChart3,
        href: "/dashboard/analytics",
    },
    {
        label: "Judges",
        icon: Users,
        href: "/dashboard/judges",
    },
    {
        label: "Roles",
        icon: KeyRound,
        href: "/dashboard/roles",
    },
]

export function DashboardSidebar() {
    const [isCollapsed, setIsCollapsed] = useState(false)
    const [isMounted, setIsMounted] = useState(false)
    const [profile, setProfile] = useState<any>(null)
    const pathname = usePathname()
    const router = useRouter()

    // Load collapsed state from localStorage on mount
    useEffect(() => {
        const savedState = localStorage.getItem("sidebarCollapsed")
        if (savedState !== null) {
            setIsCollapsed(savedState === "true")
        }
        setIsMounted(true)
    }, [])

    // Save collapsed state to localStorage whenever it changes
    useEffect(() => {
        if (isMounted) {
            localStorage.setItem("sidebarCollapsed", String(isCollapsed))
        }
    }, [isCollapsed, isMounted])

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

    const handleToggle = () => {
        setIsCollapsed(!isCollapsed)
    }
    
    const handleLogout = async () => {
        try {
            await supabase.auth.signOut()
        } finally {
            router.push("/login")
        }
    }

    return (
        <motion.aside
            initial={false}
            animate={{
                width: isCollapsed ? 80 : 240,
            }}
            transition={{
                duration: 0.3,
                ease: [0.25, 0.46, 0.45, 0.94],
            }}
            className="relative border-r border-border bg-background/40 backdrop-blur-sm"
        >
            <div className="flex h-full flex-col">
                {/* Toggle Button */}
                <div className="flex items-center justify-end p-4">
                    <button
                        onClick={handleToggle}
                        className="rounded-lg border border-border p-2 hover:bg-accent/10 transition-colors"
                        data-cursor-hover
                    >
                        {isCollapsed ? (
                            <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        ) : (
                            <ChevronLeft className="w-4 h-4 text-muted-foreground" />
                        )}
                    </button>
                </div>

                {/* Navigation */}
                <nav className="flex-1 space-y-2 px-3 py-4">
                    {menuItems.map((item) => {
                        const Icon = item.icon
                        const isActive = pathname === item.href

                        return (
                            <Link key={item.href} href={item.href}>
                                <motion.div
                                    whileHover={{ x: 4 }}
                                    className={cn(
                                        "flex items-center gap-3 rounded-lg px-3 py-3 transition-all duration-200",
                                        isActive
                                            ? "bg-accent/20 text-foreground"
                                            : "text-muted-foreground hover:bg-accent/10 hover:text-foreground"
                                    )}
                                    data-cursor-hover
                                >
                                    <Icon className="w-5 h-5 flex-shrink-0" />
                                    <AnimatePresence mode="wait">
                                        {!isCollapsed && (
                                            <motion.span
                                                initial={{ opacity: 0, width: 0 }}
                                                animate={{ opacity: 1, width: "auto" }}
                                                exit={{ opacity: 0, width: 0 }}
                                                transition={{ duration: 0.2 }}
                                                className="font-mono text-xs tracking-wider whitespace-nowrap overflow-hidden"
                                            >
                                                {item.label}
                                            </motion.span>
                                        )}
                                    </AnimatePresence>
                                </motion.div>
                            </Link>
                        )
                    })}
                </nav>

                {/* Theme Toggle */}
                <div className="border-t border-border/50 p-4">
                    <div
                        className={cn(
                            "flex items-center",
                            isCollapsed ? "justify-center" : "justify-between"
                        )}
                    >
                        {!isCollapsed && (
                            <AnimatePresence mode="wait">
                                <motion.span
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="font-mono text-xs text-muted-foreground"
                                >
                                    Theme
                                </motion.span>
                            </AnimatePresence>
                        )}
                        <ThemeToggle />
                    </div>
                </div>

                {/* User Profile Section at Bottom */}
                <div className="border-t border-border/50 p-4">
                    <div
                        className={cn(
                            "flex items-center gap-3",
                            isCollapsed && "justify-center"
                        )}
                    >
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-sky-500 flex items-center justify-center">
                            <span className="font-mono text-xs font-bold">
                                {(profile?.full_name || profile?.email || "U")
                                    .split(" ")
                                    .map((p: string) => p[0])
                                    .join("")
                                    .slice(0, 2)
                                    .toUpperCase()}
                            </span>
                        </div>
                        <AnimatePresence mode="wait">
                            {!isCollapsed && (
                                <motion.div
                                    initial={{ opacity: 0, width: 0 }}
                                    animate={{ opacity: 1, width: "auto" }}
                                    exit={{ opacity: 0, width: 0 }}
                                    transition={{ duration: 0.2 }}
                                    className="overflow-hidden"
                                >
                                    <p className="font-mono text-xs font-medium">
                                        {profile?.full_name || "User"}
                                    </p>
                                    <p className="font-mono text-[10px] text-muted-foreground">
                                        {profile?.email || "No email"}
                                    </p>
                                    <p className="font-mono text-[10px] text-muted-foreground">
                                        {profile?.role ? `Role: ${profile.role}` : "Role: public"}
                                    </p>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                    <button
                        onClick={handleLogout}
                        className={cn(
                            "mt-4 w-full rounded-lg border border-border/60 px-3 py-2 text-xs font-mono tracking-wider text-muted-foreground transition-colors hover:bg-accent/10 hover:text-foreground",
                            isCollapsed && "px-2"
                        )}
                        data-cursor-hover
                    >
                        <span className={cn("flex items-center gap-2", isCollapsed && "justify-center")}>
                            <LogOut className="h-4 w-4" />
                            {!isCollapsed && <span>Logout</span>}
                        </span>
                    </button>
                </div>
            </div>
        </motion.aside>
    )
}
