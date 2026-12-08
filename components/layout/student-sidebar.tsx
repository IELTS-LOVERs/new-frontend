"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconSearch,
} from "@tabler/icons-react"
import {
  LayoutDashboard,
  ClipboardCheck,
  BookOpen,
  BookMarked,
  ChartBar,
  GraduationCap,
  Route,
  Video,
  type KubaiIconComponent,
} from "kubai-icons-react"
import {
  LayoutDashboard as LayoutDashboardLine,
  ClipboardCheck as ClipboardCheckLine,
  BookOpen as BookOpenLine,
  BookMarked as BookMarkedLine,
  ChartBar as ChartBarLine,
  GraduationCap as GraduationCapLine,
  Route as RouteLine,
  Video as VideoLine,
} from "kubai-icons-react/line"
import { SidebarNavIcon } from "@/components/layout/sidebar-nav-icon"
import { BrandLogo } from "@/components/layout/brand-logo"
import { SidebarUserFooter } from "@/components/layout/sidebar-user-footer"
import { useSidebarCollapse } from "@/components/layout/use-sidebar-collapse"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { Separator } from "@/components/ui/separator"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useAuthStore } from "@/stores/auth.store"
import { useSidebarStore } from "@/stores/sidebar.store"
import { useMyAssignmentsQuery } from "@/hooks/use-assignments"
import { useVocabularyStatsQuery } from "@/features/vocabulary/hooks/use-vocabulary"

interface StudentNavItem {
  label: string
  href: string
  icon: KubaiIconComponent
  lineIcon: KubaiIconComponent
  iconColor: string
  exact?: boolean
  extraActivePrefixes?: string[]
  badge?: string
}

function isNavItemActive(pathname: string, item: StudentNavItem): boolean {
  if (item.exact) {
    return pathname === item.href
  }
  if (pathname.startsWith(item.href)) {
    return true
  }
  return item.extraActivePrefixes?.some((prefix) => pathname.startsWith(prefix)) ?? false
}

interface StudentSidebarContentProps {
  onNavigate?: () => void
  isMobile?: boolean
}

export function StudentSidebarContent({
  onNavigate,
  isMobile = false,
}: StudentSidebarContentProps) {
  const pathname = usePathname()
  const user = useAuthStore((s) => s.user)
  const openCommandPalette = useSidebarStore((s) => s.openCommandPalette)
  const { collapsed, toggleSidebar } = useSidebarCollapse(isMobile)

  const assignmentsQuery = useMyAssignmentsQuery({})
  const pendingCount = (assignmentsQuery.data ?? []).filter(
    (a) => a.submissionStatus === "not_started" || a.submissionStatus === "in_progress"
  ).length
  const assignmentsBadge = pendingCount > 0 ? String(pendingCount) : undefined

  const vocabStatsQuery = useVocabularyStatsQuery(user?.role === "student")
  const dueTodayCount = vocabStatsQuery.data?.dueToday ?? 0
  const vocabDueBadge = dueTodayCount > 0 ? String(dueTodayCount) : undefined

  const navItems: StudentNavItem[] = [
    {
      label: "Tổng quan",
      href: "/student",
      icon: LayoutDashboard,
      lineIcon: LayoutDashboardLine,
      iconColor: "#2563EB",
      exact: true,
    },
    {
      label: "Bài thi & Bài giao",
      href: "/student/exams",
      icon: ClipboardCheck,
      lineIcon: ClipboardCheckLine,
      iconColor: "#D97706",
      extraActivePrefixes: ["/student/assignments"],
      badge: assignmentsBadge,
    },
    {
      label: "Luyện tập",
      href: "/student/practice",
      icon: BookOpen,
      lineIcon: BookOpenLine,
      iconColor: "#0D9488",
    },
    {
      label: "Khóa học",
      href: "/student/courses",
      icon: Video,
      lineIcon: VideoLine,
      iconColor: "#1749B8",
    },
    {
      label: "Lộ trình học",
      href: "/student/plan",
      icon: Route,
      lineIcon: RouteLine,
      iconColor: "#0284C7",
    },
    {
      label: "Sổ từ vựng",
      href: "/student/vocabulary",
      icon: BookMarked,
      lineIcon: BookMarkedLine,
      iconColor: "#1749B8",
      badge: vocabDueBadge,
    },
    {
      label: "Tiến độ & Kết quả",
      href: "/student/progress",
      icon: ChartBar,
      lineIcon: ChartBarLine,
      iconColor: "#0284C7",
      extraActivePrefixes: ["/student/results"],
    },
    {
      label: "Lớp học",
      href: "/student/classes",
      icon: GraduationCap,
      lineIcon: GraduationCapLine,
      iconColor: "#059669",
    },
  ]

  return (
    <div className="flex h-full w-full flex-col bg-sidebar text-sidebar-foreground">
      {/* Top Brand Header */}
      <div
        className={cn(
          "flex h-12 shrink-0 items-center border-b border-border/80 transition-all",
          collapsed ? "justify-center px-2" : "justify-between px-3.5"
        )}
      >
        {!collapsed ? (
          <>
            <BrandLogo href="/student" size="sm" />
            {!isMobile && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={toggleSidebar}
                    className="shrink-0 text-muted-foreground hover:text-foreground"
                    aria-label="Thu gọn thanh điều hướng (Ctrl+B)"
                  >
                    <IconLayoutSidebarLeftCollapse />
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
                className="text-muted-foreground hover:text-foreground"
                aria-label="Mở rộng thanh điều hướng (Ctrl+B)"
              >
                <IconLayoutSidebarLeftExpand />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              Mở rộng thanh điều hướng (Ctrl+B)
            </TooltipContent>
          </Tooltip>
        )}
      </div>

      {/* Pinned Quick Search */}
      <div className={cn(collapsed ? "p-2" : "px-2.5 pt-2.5 pb-1")}>
        {collapsed ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon-sm"
                onClick={() => {
                  onNavigate?.()
                  openCommandPalette()
                }}
                className="mx-auto flex border-border/90 bg-surface shadow-[var(--elevation-card)]"
                aria-label="Tìm kiếm nhanh (⌘K)"
              >
                <IconSearch />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              Tìm kiếm nhanh (⌘K)
            </TooltipContent>
          </Tooltip>
        ) : (
          <button
            type="button"
            onClick={() => {
              onNavigate?.()
              openCommandPalette()
            }}
            className="flex h-8 w-full items-center justify-between gap-2 rounded-md border border-border/90 bg-surface px-2.5 text-xs text-muted-foreground shadow-[var(--elevation-card)] transition-colors hover:border-border-strong hover:text-foreground"
            aria-label="Tìm kiếm nhanh (⌘K)"
          >
            <span className="flex items-center gap-2 truncate">
              <IconSearch className="size-3.5 shrink-0" />
              <span className="truncate">Tìm kiếm…</span>
            </span>
            <Kbd className="shrink-0 font-mono text-[10px]">⌘K</Kbd>
          </button>
        )}
      </div>

      {/* Navigation list */}
      <nav
        aria-label="Điều hướng học viên"
        className={cn("flex flex-1 flex-col gap-1 overflow-y-auto", collapsed ? "px-2 py-3" : "px-2.5 py-3")}
      >
        {!collapsed ? (
          <div className="mb-1 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Học tập
          </div>
        ) : (
          <Separator className="my-1 opacity-50" />
        )}

        {navItems.map((item) => {
          const isActive = isNavItemActive(pathname, item)

          if (collapsed) {
            return (
              <Tooltip key={item.href}>
                <TooltipTrigger asChild>
                  <Link
                    href={item.href}
                    onClick={() => onNavigate?.()}
                    aria-label={item.label}
                    aria-current={isActive ? "page" : undefined}
                    data-kubai-trigger={isActive ? "" : undefined}
                    className={cn(
                      "group mx-auto flex size-9 items-center justify-center rounded-md border text-xs font-medium transition-colors",
                      isActive
                        ? "sidebar-nav-active border-transparent bg-surface text-primary"
                        : "border-transparent text-text-secondary hover:bg-sidebar-accent/70 hover:text-foreground"
                    )}
                  >
                    <SidebarNavIcon item={item} active={isActive} />
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right" className="flex items-center gap-1.5">
                  <span>{item.label}</span>
                  {item.badge && (
                    <Badge variant="secondary" className="px-1 py-0 font-sans text-[10px] font-semibold tabular-nums">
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
              aria-current={isActive ? "page" : undefined}
              data-kubai-trigger={isActive ? "" : undefined}
              className={cn(
                "group flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors",
                isActive
                  ? "sidebar-nav-active border-transparent bg-surface font-semibold text-primary"
                  : "border-transparent text-text-secondary hover:bg-sidebar-accent/70 hover:text-foreground"
              )}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <SidebarNavIcon item={item} active={isActive} />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge && (
                <Badge
                  variant={isActive ? "default" : "secondary"}
                  className="h-[18px] min-w-[18px] justify-center rounded px-1.5 py-0 font-sans text-[11px] font-semibold tabular-nums"
                >
                  {item.badge}
                </Badge>
              )}
            </Link>
          )
        })}
      </nav>

      {/* User profile footer */}
      <SidebarUserFooter
        collapsed={collapsed}
        isProfileActive={pathname.startsWith("/student/profile")}
        profileHref="/student/profile"
        profileLabel="Hồ sơ & Mục tiêu"
        passwordHref="/student/profile#password"
        subtitle={`Mục tiêu Band ${user?.targetBand ?? 6.5}`}
        collapsedHint="Bấm để mở menu hồ sơ"
        onNavigate={onNavigate}
      />
    </div>
  )
}

export function StudentSidebar() {
  const isCollapsed = useSidebarStore((s) => s.isCollapsed)

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-screen shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-in-out lg:flex lg:py-2",
        isCollapsed ? "w-16" : "w-56"
      )}
    >
      <StudentSidebarContent />
    </aside>
  )
}
