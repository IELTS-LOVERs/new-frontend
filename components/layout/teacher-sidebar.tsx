"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  IconArrowsExchange,
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconPlus,
  IconSearch,
} from "@tabler/icons-react"
import {
  Award,
  ChartBar,
  ClipboardCheck,
  CloudUpload,
  Folders,
  GraduationCap,
  LayoutDashboard,
  Library,
  Target,
  Users,
  Video,
  type KubaiIconComponent,
} from "kubai-icons-react"
import {
  Award as AwardLine,
  ChartBar as ChartBarLine,
  ClipboardCheck as ClipboardCheckLine,
  CloudUpload as CloudUploadLine,
  Folders as FoldersLine,
  GraduationCap as GraduationCapLine,
  LayoutDashboard as LayoutDashboardLine,
  Library as LibraryLine,
  Target as TargetLine,
  Users as UsersLine,
  Video as VideoLine,
} from "kubai-icons-react/line"
import { BrandLogo } from "@/components/layout/brand-logo"
import { SidebarNavIcon } from "@/components/layout/sidebar-nav-icon"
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAuthStore } from "@/stores/auth.store"
import { useSidebarStore } from "@/stores/sidebar.store"
import { usePendingGradingQuery } from "@/hooks/use-grading"

interface NavItem {
  label: string
  href: string
  icon: KubaiIconComponent
  lineIcon: KubaiIconComponent
  iconColor: string
  exact?: boolean
  extraActivePrefixes?: string[]
  badge?: string
}

interface NavGroup {
  title: string
  items: NavItem[]
}

function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (item.exact) {
    return pathname === item.href
  }
  if (pathname.startsWith(item.href)) {
    return true
  }
  return item.extraActivePrefixes?.some((prefix) => pathname.startsWith(prefix)) ?? false
}

interface TeacherSidebarContentProps {
  onNavigate?: () => void
  isMobile?: boolean
}

export function TeacherSidebarContent({ onNavigate, isMobile = false }: TeacherSidebarContentProps) {
  const pathname = usePathname()
  const user = useAuthStore((s) => s.user)
  const openCommandPalette = useSidebarStore((s) => s.openCommandPalette)
  const isAdmin = user?.role === "admin"
  const isGrader = user?.role === "teacher" && user?.teacherProfile?.mode === "grader"
  const canQueryTeacher = Boolean(user && (user.role === "teacher" || user.role === "admin"))
  const { collapsed, toggleSidebar } = useSidebarCollapse(isMobile)

  const pendingGradingQuery = usePendingGradingQuery(canQueryTeacher)
  const pendingGradingCount =
    pendingGradingQuery.data?.totalPending ?? pendingGradingQuery.data?.items?.length ?? 0
  const pendingGradingBadge = pendingGradingCount > 0 ? String(pendingGradingCount) : undefined

  const submissionsNavItem: NavItem = {
    label: "Bài nộp & Chấm điểm",
    href: "/teacher/submissions",
    icon: Award,
    lineIcon: AwardLine,
    iconColor: "#EA580C",
    extraActivePrefixes: ["/teacher/grading"],
    badge: pendingGradingBadge,
  }

  const classAndStudentGroup: NavGroup = {
    title: "Lớp học & Học viên",
    items: [
      {
        label: "Lớp học",
        href: "/teacher/classes",
        icon: GraduationCap,
        lineIcon: GraduationCapLine,
        iconColor: "#0D9488",
      },
      {
        label: "Học viên",
        href: "/teacher/students",
        icon: Users,
        lineIcon: UsersLine,
        iconColor: "#059669",
      },
    ],
  }

  const navGroups: NavGroup[] = isGrader
    ? [
        {
          title: "Chấm điểm",
          items: [submissionsNavItem],
        },
        classAndStudentGroup,
      ]
    : [
        {
          title: "Tổng quan & Phân tích",
          items: [
            {
              label: "Tổng quan",
              href: "/teacher",
              icon: LayoutDashboard,
              lineIcon: LayoutDashboardLine,
              iconColor: "#2563EB",
              exact: true,
            },
            {
              label: "Thống kê & Phân tích",
              href: "/teacher/analytics",
              icon: ChartBar,
              lineIcon: ChartBarLine,
              iconColor: "#0284C7",
            },
          ],
        },
        classAndStudentGroup,
        {
          title: "Giao bài & Chấm điểm",
          items: [
            {
              label: "Giao bài",
              href: "/teacher/assignments",
              icon: ClipboardCheck,
              lineIcon: ClipboardCheckLine,
              iconColor: "#D97706",
            },
            {
              label: "Test đầu vào",
              href: "/teacher/placement",
              icon: Target,
              lineIcon: TargetLine,
              iconColor: "#1749B8",
            },
            submissionsNavItem,
          ],
        },
        {
          title: "Học liệu",
          items: [
            {
              label: "Đề thi & Bộ đề",
              href: "/teacher/materials/exams",
              icon: Folders,
              lineIcon: FoldersLine,
              iconColor: "#1749B8",
              extraActivePrefixes: ["/teacher/exams", "/teacher/practices", "/teacher/collections"],
            },
            {
              label: "Ngân hàng & Kho tệp",
              href: "/teacher/materials/bank",
              icon: Library,
              lineIcon: LibraryLine,
              iconColor: "#475569",
              extraActivePrefixes: ["/teacher/questions", "/teacher/media"],
            },
            {
              label: "Nhập đề (AI)",
              href: "/teacher/materials/import",
              icon: CloudUpload,
              lineIcon: CloudUploadLine,
              iconColor: "#0D9488",
            },
            {
              label: "Khóa học",
              href: "/teacher/courses",
              icon: Video,
              lineIcon: VideoLine,
              iconColor: "#1749B8",
            },
          ],
        },
      ]

  const renderNavItem = (item: NavItem) => {
    const isActive = isNavItemActive(pathname, item)

    if (collapsed) {
      return (
        <Tooltip key={item.href}>
          <TooltipTrigger asChild>
            <Link
              href={item.href}
              onClick={onNavigate}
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
        onClick={onNavigate}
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
            variant={isActive ? "default" : "pending"}
            className="h-[18px] min-w-[18px] justify-center rounded px-1.5 py-0 font-sans text-[11px] font-semibold tabular-nums"
          >
            {item.badge}
          </Badge>
        )}
      </Link>
    )
  }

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
            <BrandLogo href={isGrader ? "/teacher/submissions" : "/teacher"} size="sm" />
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

      {/* Pinned Quick Search & Quick Create */}
      <div
        className={cn(
          "flex gap-1.5",
          collapsed ? "flex-col items-center p-2" : "items-center px-2.5 pt-2.5 pb-1"
        )}
      >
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
            className="flex h-8 min-w-0 flex-1 items-center justify-between gap-1.5 rounded-md border border-border/90 bg-surface px-2 text-xs text-muted-foreground shadow-[var(--elevation-card)] transition-colors hover:border-border-strong hover:text-foreground"
            aria-label="Tìm kiếm nhanh (⌘K)"
          >
            <span className="flex items-center gap-1.5 truncate">
              <IconSearch className="size-3.5 shrink-0" />
              <span className="truncate">Tìm kiếm…</span>
            </span>
            <Kbd className="shrink-0 font-mono text-[10px]">⌘K</Kbd>
          </button>
        )}

        {!isGrader && (
          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon-sm"
                    className={cn(
                      "shrink-0 border-border/90 bg-surface text-muted-foreground shadow-[var(--elevation-card)] hover:text-foreground",
                      collapsed && "mx-auto flex"
                    )}
                    aria-label="Tạo mới nhanh"
                  >
                    <IconPlus />
                  </Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent side={collapsed ? "right" : "bottom"}>
                Tạo mới nhanh
              </TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="start" side={collapsed ? "right" : "bottom"} className="w-52">
              <DropdownMenuGroup>
                <DropdownMenuItem asChild onSelect={onNavigate}>
                  <Link href="/teacher/exams/new" className="cursor-pointer text-xs">
                    Đề thi mới
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild onSelect={onNavigate}>
                  <Link
                    href="/teacher/materials/bank?tab=questions&open=new"
                    className="cursor-pointer text-xs"
                  >
                    Câu hỏi mới
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild onSelect={onNavigate}>
                  <Link href="/teacher/classes?action=create" className="cursor-pointer text-xs">
                    Lớp học mới
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild onSelect={onNavigate}>
                  <Link href="/teacher/assignments?action=assign" className="cursor-pointer text-xs">
                    Giao bài tập
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* Navigation Links */}
      <nav
        aria-label="Điều hướng giáo viên"
        className={cn("flex flex-1 flex-col gap-3.5 overflow-y-auto", collapsed ? "px-2 py-3" : "px-2.5 py-3")}
      >
        {navGroups.map((group) => (
          <div key={group.title} className="flex flex-col gap-1">
            {!collapsed ? (
              <div className="mb-0.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {group.title}
              </div>
            ) : (
              <Separator className="my-1 opacity-50" />
            )}
            {group.items.map(renderNavItem)}
          </div>
        ))}
      </nav>

      {isAdmin && (
        <div className={cn("px-2 pb-2", collapsed && "flex justify-center")}>
          {collapsed ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  asChild
                  variant="outline"
                  size="icon"
                  className="size-9 rounded-md border-border bg-surface text-text-secondary hover:border-border-strong hover:text-primary"
                >
                  <Link
                    href="/admin"
                    onClick={onNavigate}
                    aria-label="Chuyển sang Quản trị"
                  >
                    <IconArrowsExchange size={16} aria-hidden />
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">
                Chuyển sang Quản trị
              </TooltipContent>
            </Tooltip>
          ) : (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="w-full justify-between gap-2 rounded-md border-border bg-surface px-2.5 text-xs font-medium text-text-secondary hover:border-border-strong hover:text-primary"
            >
              <Link href="/admin" onClick={onNavigate}>
                <span className="truncate">Chuyển sang Quản trị</span>
                <IconArrowsExchange size={15} className="shrink-0" aria-hidden />
              </Link>
            </Button>
          )}
        </div>
      )}

      {/* User profile footer */}
      <SidebarUserFooter
        collapsed={collapsed}
        isProfileActive={pathname.startsWith("/teacher/settings")}
        profileHref="/teacher/settings"
        profileLabel="Cài đặt & Hồ sơ"
        passwordHref="/teacher/settings#password"
        subtitle={
          isAdmin ? "Quản trị viên" : isGrader ? "Giáo viên chấm bài" : "Giáo viên phụ trách"
        }
        collapsedHint="Bấm để mở menu tài khoản"
        onNavigate={onNavigate}
      />
    </div>
  )
}

export function TeacherSidebar() {
  const isCollapsed = useSidebarStore((s) => s.isCollapsed)

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-screen shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-in-out lg:flex lg:py-2",
        isCollapsed ? "w-16" : "w-56"
      )}
    >
      <TeacherSidebarContent />
    </aside>
  )
}
