"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  IconAward,
  IconBook,
  IconChartBar,
  IconLayoutDashboard,
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconPencil,
  IconSchool,
} from "@tabler/icons-react"
import { BrandLogo } from "@/components/layout/brand-logo"
import { SidebarUserFooter } from "@/components/layout/sidebar-user-footer"
import { useSidebarCollapse } from "@/components/layout/use-sidebar-collapse"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useAuthStore } from "@/stores/auth.store"
import { useSidebarStore } from "@/stores/sidebar.store"
import { useMyAssignmentsQuery } from "@/hooks/use-assignments"

interface StudentSidebarContentProps {
  onNavigate?: () => void
  isMobile?: boolean
}

export function StudentSidebarContent({
  onNavigate,
  isMobile = false,
}: StudentSidebarContentProps) {
  const pathname = usePathname()
  const { user } = useAuthStore()
  const { collapsed, toggleSidebar } = useSidebarCollapse(isMobile)

  const assignmentsQuery = useMyAssignmentsQuery({})
  const pendingCount = (assignmentsQuery.data ?? []).filter(
    (a) => a.submissionStatus === "not_started" || a.submissionStatus === "in_progress"
  ).length
  const assignmentsBadge =
    pendingCount > 0 ? String(pendingCount) : undefined

  const navItems = [
    { label: "Tổng quan", href: "/student", icon: IconLayoutDashboard },
    { label: "Lớp học", href: "/student/classes", icon: IconSchool },
    { label: "Luyện tập", href: "/student/practice", icon: IconBook },
    { label: "Đề thi", href: "/student/exams", icon: IconPencil, badge: assignmentsBadge },
    { label: "Kết quả", href: "/student/results", icon: IconAward },
    { label: "Tiến độ", href: "/student/progress", icon: IconChartBar },
  ]

  return (
    <div className="flex h-full w-full flex-col bg-sidebar text-sidebar-foreground">
      {/* Top Header */}
      <div
        className={cn(
          "flex h-16 items-center border-b border-border transition-all",
          collapsed ? "justify-center px-2" : "justify-between px-4 sm:px-5"
        )}
      >
        {!collapsed ? (
          <>
            <BrandLogo href="/student" />
            {!isMobile && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={toggleSidebar}
                    className="size-8 text-muted-foreground hover:text-foreground shrink-0 rounded-lg hover:bg-muted"
                    aria-label="Thu gọn thanh điều hướng (Ctrl+B)"
                  >
                    <IconLayoutSidebarLeftCollapse size={18} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  Thu gọn thanh điều hướng (Ctrl+B)
                </TooltipContent>
              </Tooltip>
            )}
          </>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={toggleSidebar}
                className="size-9 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted"
                aria-label="Mở rộng thanh điều hướng (Ctrl+B)"
              >
                <IconLayoutSidebarLeftExpand size={18} />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              Mở rộng thanh điều hướng (Ctrl+B)
            </TooltipContent>
          </Tooltip>
        )}
      </div>

      {/* Navigation list */}
      <div className={cn("flex-1 overflow-y-auto space-y-1", collapsed ? "px-2 py-3" : "px-3 py-4")}>
        {!collapsed ? (
          <div className="px-3 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Học tập
          </div>
        ) : (
          <Separator className="my-2 opacity-50" />
        )}
        {navItems.map((item) => {
          const isActive =
            item.href === "/student"
              ? pathname === "/student"
              : pathname.startsWith(item.href)

          if (collapsed) {
            return (
              <Tooltip key={item.href}>
                <TooltipTrigger asChild>
                  <Link
                    href={item.href}
                    onClick={() => onNavigate?.()}
                    className={cn(
                      "flex size-9 mx-auto items-center justify-center rounded-xl text-xs font-medium transition-colors",
                      isActive
                        ? "bg-secondary text-foreground font-semibold"
                        : "text-muted-foreground hover:bg-accent hover:text-foreground"
                    )}
                  >
                    <item.icon size={18} className={cn(
                        "transition-colors shrink-0",
                        isActive ? "text-primary" : "text-muted-foreground"
                      )} />
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right" className="flex items-center gap-1.5">
                  <span>{item.label}</span>
                  {item.badge && (
                    <Badge variant="secondary" className="px-1 py-0 text-[10px]">
                      {item.badge}
                    </Badge>
                  )}
                </TooltipContent>
              </Tooltip>
            )
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => onNavigate?.()}
              className={cn(
                "group flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-colors",
                isActive
                  ? "bg-secondary text-foreground font-semibold"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <div className="flex items-center gap-2.5">
                <item.icon size={16} className={cn(
                    "transition-colors",
                    isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                  )} />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <Badge
                  variant={isActive ? "default" : "secondary"}
                  className="px-1.5 py-0 text-[10px] h-4.5 min-w-4.5 font-mono justify-center"
                >
                  {item.badge}
                </Badge>
              )}
            </Link>
          )
        })}
      </div>

      {/* User profile footer */}
      <SidebarUserFooter
        collapsed={collapsed}
        isProfileActive={pathname.startsWith("/student/profile")}
        profileHref="/student/profile"
        profileLabel="Hồ sơ của tôi"
        passwordHref="/student/profile#password"
        subtitle={`Mục tiêu Band ${user?.targetBand ?? 6.5}`}
        collapsedHint="Bấm để mở menu hồ sơ"
        onNavigate={onNavigate}
      />
    </div>
  )
}

export function StudentSidebar() {
  const { isCollapsed } = useSidebarStore()

  return (
    <aside
      className={cn(
        "sticky top-0 hidden md:flex h-screen flex-col border-r border-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-in-out shrink-0",
        isCollapsed ? "w-16" : "w-64"
      )}
    >
      <StudentSidebarContent />
    </aside>
  )
}
