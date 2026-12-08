"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  IconArrowsExchange,
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconSearch,
} from "@tabler/icons-react"
import {
  CreditCard,
  LayoutDashboard,
  Shield,
  Sparkles,
  TriangleAlert,
  type KubaiIconComponent,
} from "kubai-icons-react"
import {
  CreditCard as CreditCardLine,
  LayoutDashboard as LayoutDashboardLine,
  Shield as ShieldLine,
  Sparkles as SparklesLine,
  TriangleAlert as TriangleAlertLine,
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
import { useAntiCheatTriageQuery, useUsersQuery } from "@/hooks/use-admin"

interface AdminNavItem {
  label: string
  href: string
  icon: KubaiIconComponent
  lineIcon: KubaiIconComponent
  iconColor: string
  exact?: boolean
  extraActivePrefixes?: string[]
  badge?: string
  badgeVariant?: "default" | "secondary" | "pending" | "overdue"
}

function isNavItemActive(pathname: string, item: AdminNavItem): boolean {
  if (item.exact) {
    return pathname === item.href
  }
  if (pathname.startsWith(item.href)) {
    return true
  }
  return item.extraActivePrefixes?.some((prefix) => pathname.startsWith(prefix)) ?? false
}

interface AdminSidebarContentProps {
  onNavigate?: () => void
  isMobile?: boolean
}

export function AdminSidebarContent({
  onNavigate,
  isMobile = false,
}: AdminSidebarContentProps) {
  const pathname = usePathname()
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  const openCommandPalette = useSidebarStore((s) => s.openCommandPalette)
  const isAdmin = user?.role === "admin"
  const { collapsed, toggleSidebar } = useSidebarCollapse(isMobile)

  const pendingUsersQuery = useUsersQuery({ status: "pending", limit: 1 }, isAdmin)
  const suspiciousQuery = useAntiCheatTriageQuery(
    { riskTier: "actionable", reviewStatus: "pending", limit: 1 },
    isAdmin
  )

  const pendingCount =
    pendingUsersQuery.data?.meta?.summary?.byStatus?.pending ??
    pendingUsersQuery.data?.meta?.total ??
    pendingUsersQuery.data?.items?.length ??
    0
  const suspiciousCount = suspiciousQuery.data?.meta?.total ?? 0

  const navItems: AdminNavItem[] = [
    {
      label: "Tổng quan hệ thống",
      href: "/admin",
      icon: LayoutDashboard,
      lineIcon: LayoutDashboardLine,
      iconColor: "#2563EB",
      exact: true,
    },
    {
      label: "Quản lý người dùng",
      href: "/admin/users",
      icon: Shield,
      lineIcon: ShieldLine,
      iconColor: "#0D9488",
      extraActivePrefixes: ["/admin/students"],
      badge: pendingCount > 0 ? String(pendingCount) : undefined,
      badgeVariant: "pending",
    },
    {
      label: "Giám sát & Chống gian lận",
      href: "/admin/monitoring",
      icon: TriangleAlert,
      lineIcon: TriangleAlertLine,
      iconColor: "#EA580C",
      badge: suspiciousCount > 0 ? String(suspiciousCount) : undefined,
      badgeVariant: "overdue",
    },
    {
      label: "AI & Hạn mức",
      href: "/admin/ai",
      icon: Sparkles,
      lineIcon: SparklesLine,
      iconColor: "#1749B8",
    },
    {
      label: "Thanh toán & Gói PRO",
      href: "/admin/billing",
      icon: CreditCard,
      lineIcon: CreditCardLine,
      iconColor: "#8C4D07",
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
            <BrandLogo href="/admin" size="sm" />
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
        aria-label="Điều hướng quản trị"
        className={cn("flex flex-1 flex-col gap-1 overflow-y-auto", collapsed ? "px-2 py-3" : "px-2.5 py-3")}
      >
        {!collapsed ? (
          <div className="mb-1 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Quản trị hệ thống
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
                "group flex items-center justify-between gap-2 rounded-md border px-2 py-1.5 text-xs font-medium transition-colors",
                isActive
                  ? "sidebar-nav-active border-transparent bg-surface font-semibold text-primary"
                  : "border-transparent text-text-secondary hover:bg-sidebar-accent/70 hover:text-foreground"
              )}
            >
              <span className="flex min-w-0 items-center gap-2">
                <SidebarNavIcon item={item} active={isActive} />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge && (
                <Badge
                  variant={isActive ? "default" : (item.badgeVariant ?? "secondary")}
                  className="h-[18px] min-w-[18px] justify-center rounded px-1.5 py-0 font-sans text-[11px] font-semibold tabular-nums"
                >
                  {item.badge}
                </Badge>
              )}
            </Link>
          )
        })}
      </nav>

      {isAdmin && (
        <div className={cn("px-2 pb-2", collapsed && "flex justify-center")}>
          {collapsed ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => {
                    onNavigate?.()
                    router.push("/teacher")
                  }}
                  aria-label="Chuyển sang Giáo viên"
                  className="size-9 rounded-md border-border bg-surface text-text-secondary hover:border-border-strong hover:text-primary"
                >
                  <IconArrowsExchange size={16} aria-hidden />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">
                Chuyển sang Giáo viên
              </TooltipContent>
            </Tooltip>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onNavigate?.()
                router.push("/teacher")
              }}
              className="w-full justify-between gap-2 rounded-md border-border bg-surface px-2.5 text-xs font-medium text-text-secondary hover:border-border-strong hover:text-primary"
            >
              <span className="truncate">Chuyển sang Giáo viên</span>
              <IconArrowsExchange size={15} className="shrink-0" aria-hidden />
            </Button>
          )}
        </div>
      )}

      {/* User profile footer */}
      <SidebarUserFooter
        collapsed={collapsed}
        isProfileActive={pathname.startsWith("/admin/settings")}
        profileHref="/admin/settings"
        profileLabel="Cài đặt tài khoản"
        passwordHref="/admin/settings#password"
        subtitle="Quản trị viên hệ thống"
        collapsedHint="Bấm để mở menu quản trị"
        onNavigate={onNavigate}
      />
    </div>
  )
}

export function AdminSidebar() {
  const isCollapsed = useSidebarStore((s) => s.isCollapsed)

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-screen shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-in-out lg:flex lg:py-2",
        isCollapsed ? "w-16" : "w-60"
      )}
    >
      <AdminSidebarContent />
    </aside>
  )
}
