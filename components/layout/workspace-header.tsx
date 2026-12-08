"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { IconMenu2, IconSearch } from "@tabler/icons-react"
import { AdminSidebar, AdminSidebarContent } from "@/components/layout/admin-sidebar"
import { AppShellController, type AppShellRole } from "@/components/layout/app-shell-controller"
import { UserAccountMenuContent } from "@/components/layout/sidebar-user-footer"
import { StudentSidebar, StudentSidebarContent } from "@/components/layout/student-sidebar"
import { TeacherSidebar, TeacherSidebarContent } from "@/components/layout/teacher-sidebar"
import { UserAvatar } from "@/components/shared/user-avatar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { useLogoutMutation } from "@/hooks/use-auth"
import { NotificationBellPopover } from "@/features/notifications/components/notification-bell-popover"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/stores/auth.store"
import { useSidebarStore } from "@/stores/sidebar.store"

export interface WorkspaceCrumb {
  label: string
  href?: string
}

export interface WorkspaceHeaderProps {
  breadcrumbs?: WorkspaceCrumb[]
  title: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
  className?: string
  children?: React.ReactNode
}

interface RegisteredHeaderConfig {
  breadcrumbs?: WorkspaceCrumb[]
  title: React.ReactNode
  actions?: React.ReactNode
}

interface WorkspaceHeaderContextValue {
  setHeaderConfig: React.Dispatch<React.SetStateAction<RegisteredHeaderConfig | null>>
}

const WorkspaceHeaderContext = React.createContext<WorkspaceHeaderContextValue | null>(null)

export function deriveSectionTitleFromPathname(pathname: string): string {
  if (pathname === "/student") return "Tổng quan"
  if (pathname.startsWith("/student/exams") || pathname.startsWith("/student/assignments")) {
    return "Bài thi & Bài giao"
  }
  if (pathname.startsWith("/student/practice")) return "Luyện tập"
  if (pathname.startsWith("/student/progress") || pathname.startsWith("/student/results")) {
    return "Tiến độ & Kết quả"
  }
  if (pathname.startsWith("/student/classes")) return "Lớp học"
  if (pathname.startsWith("/student/courses")) return "Khóa học"
  if (pathname.startsWith("/student/upgrade")) return "Nâng cấp PRO"
  if (pathname.startsWith("/student/profile")) return "Hồ sơ & Mục tiêu"

  if (pathname === "/teacher") return "Tổng quan"
  if (pathname.startsWith("/teacher/analytics")) return "Thống kê & Phân tích"
  if (pathname.startsWith("/teacher/classes")) return "Lớp học"
  if (pathname.startsWith("/teacher/students")) return "Học viên"
  if (pathname.startsWith("/teacher/assignments")) return "Giao bài"
  if (pathname.startsWith("/teacher/courses")) return "Khóa học"
  if (pathname.startsWith("/teacher/submissions") || pathname.startsWith("/teacher/grading")) {
    return "Bài nộp & Chấm điểm"
  }
  if (
    pathname.startsWith("/teacher/materials/exams") ||
    pathname.startsWith("/teacher/exams") ||
    pathname.startsWith("/teacher/practices") ||
    pathname.startsWith("/teacher/collections")
  ) {
    return "Đề thi & Bộ đề"
  }
  if (
    pathname.startsWith("/teacher/materials/bank") ||
    pathname.startsWith("/teacher/questions") ||
    pathname.startsWith("/teacher/media")
  ) {
    return "Ngân hàng & Kho tệp"
  }
  if (pathname.startsWith("/teacher/settings")) return "Cài đặt & Hồ sơ"

  if (pathname === "/admin") return "Tổng quan hệ thống"
  if (pathname.startsWith("/admin/settings")) return "Cài đặt tài khoản"
  if (pathname.startsWith("/admin/users") || pathname.startsWith("/admin/students")) {
    return "Quản lý người dùng"
  }
  if (pathname.startsWith("/admin/monitoring")) return "Giám sát & Chống gian lận"
  if (pathname.startsWith("/admin/billing")) return "Thanh toán & Gói PRO"

  return "IELTS LOVERs"
}

export function WorkspaceHeaderBar({
  breadcrumbs,
  title,
  actions,
  className,
}: {
  breadcrumbs?: WorkspaceCrumb[]
  title: React.ReactNode
  actions?: React.ReactNode
  className?: string
}) {
  const trail = React.useMemo(() => {
    if (!breadcrumbs || breadcrumbs.length === 0) return []
    const last = breadcrumbs[breadcrumbs.length - 1]
    if (!last.href && typeof title === "string" && last.label === title) {
      return breadcrumbs.slice(0, -1)
    }
    return breadcrumbs
  }, [breadcrumbs, title])

  return (
    <header
      data-slot="workspace-header"
      className={cn(
        "flex h-12 w-full shrink-0 items-center justify-between gap-4 border-b border-border/80 bg-surface px-4 sm:px-6",
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        {trail.length > 0 && (
          <Breadcrumb className="hidden shrink-0 sm:block">
            <BreadcrumbList className="gap-1 text-xs sm:gap-1.5">
              {trail.map((crumb, index) => (
                <React.Fragment key={`${crumb.label}-${index}`}>
                  <BreadcrumbItem>
                    {crumb.href ? (
                      <BreadcrumbLink asChild className="text-xs text-muted-foreground hover:text-foreground">
                        <Link href={crumb.href}>{crumb.label}</Link>
                      </BreadcrumbLink>
                    ) : (
                      <span className="text-xs text-muted-foreground">{crumb.label}</span>
                    )}
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                </React.Fragment>
              ))}
            </BreadcrumbList>
          </Breadcrumb>
        )}
        <h1 className="truncate font-heading text-sm font-semibold tracking-tight text-foreground sm:text-base">
          {title}
        </h1>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <NotificationBellPopover />
        {actions}
      </div>
    </header>
  )
}

export function WorkspaceHeader({
  breadcrumbs,
  title,
  description,
  actions,
  className,
  children,
}: WorkspaceHeaderProps) {
  const context = React.useContext(WorkspaceHeaderContext)
  const setHeaderConfig = context?.setHeaderConfig

  React.useEffect(() => {
    if (!setHeaderConfig) return
    setHeaderConfig({ breadcrumbs, title, actions })
    return () => {
      setHeaderConfig(null)
    }
  }, [setHeaderConfig, breadcrumbs, title, actions])

  if (context) {
    const hasMobileExtras = Boolean(actions || description || children)
    if (!hasMobileExtras) return null
    return (
      <div className={cn("mb-4 flex flex-col gap-2 lg:hidden", className)}>
        {(description || actions) && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            {description && (
              <div className="text-xs leading-normal text-muted-foreground">{description}</div>
            )}
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </div>
        )}
        {children}
      </div>
    )
  }

  return (
    <div className={cn("flex flex-col", className)}>
      <WorkspaceHeaderBar breadcrumbs={breadcrumbs} title={title} actions={actions} />
      {(description || children) && (
        <div className="flex flex-col gap-2 px-4 pt-3 sm:px-6">
          {description && (
            <div className="text-xs leading-normal text-muted-foreground">{description}</div>
          )}
          {children}
        </div>
      )}
    </div>
  )
}

export function MobileTopBar({
  role,
  title,
  onOpenMenu,
}: {
  role: AppShellRole
  title?: React.ReactNode
  onOpenMenu?: () => void
}) {
  const pathname = usePathname()
  const user = useAuthStore((s) => s.user)
  const openCommandPalette = useSidebarStore((s) => s.openCommandPalette)
  const logoutMutation = useLogoutMutation()
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)

  const resolvedTitle = title ?? deriveSectionTitleFromPathname(pathname)
  const isTeacherOrAdmin = role === "teacher" || role === "admin"
  const profileHref = role === "admin" ? "/admin/settings" : role === "teacher" ? "/teacher/settings" : "/student/profile"
  const profileLabel = isTeacherOrAdmin ? "Cài đặt & Hồ sơ" : "Hồ sơ & Mục tiêu"
  const passwordHref = `${profileHref}#password`

  return (
    <header
      data-slot="mobile-top-bar"
      className="sticky top-0 z-20 flex h-12 w-full shrink-0 items-center justify-between gap-2 border-b border-border bg-surface/95 px-3 backdrop-blur-sm sm:px-4 lg:hidden"
    >
      <div className="flex min-w-0 items-center gap-2">
        <Sheet
          open={mobileMenuOpen}
          onOpenChange={(open) => {
            setMobileMenuOpen(open)
            if (open) onOpenMenu?.()
          }}
        >
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              className="shrink-0 text-foreground"
              aria-label="Mở menu điều hướng"
            >
              <IconMenu2 />
            </Button>
          </SheetTrigger>
          <SheetContent
            side="left"
            showCloseButton={false}
            className="w-64 p-0 sm:max-w-xs"
          >
            <SheetTitle className="sr-only">Menu điều hướng</SheetTitle>
            <SheetDescription className="sr-only">
              Điều hướng các trang chức năng theo vai trò
            </SheetDescription>
            {role === "admin" ? (
              <AdminSidebarContent onNavigate={() => setMobileMenuOpen(false)} isMobile />
            ) : role === "teacher" ? (
              <TeacherSidebarContent onNavigate={() => setMobileMenuOpen(false)} isMobile />
            ) : (
              <StudentSidebarContent onNavigate={() => setMobileMenuOpen(false)} isMobile />
            )}
          </SheetContent>
        </Sheet>

        <span className="truncate font-heading text-sm font-semibold text-foreground">
          {resolvedTitle}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <NotificationBellPopover />
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={openCommandPalette}
          className="text-muted-foreground hover:text-foreground"
          aria-label="Tìm kiếm nhanh (⌘K)"
        >
          <IconSearch />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="rounded-md ring-1 ring-border transition-opacity hover:opacity-90"
              aria-label="Tài khoản và đăng xuất"
            >
              <UserAvatar
                fullName={user?.fullName}
                avatarUrl={user?.avatarUrl}
                size="xs"
              />
            </button>
          </DropdownMenuTrigger>
          <UserAccountMenuContent
            fullName={user?.fullName}
            email={user?.email}
            avatarUrl={user?.avatarUrl}
            profileHref={profileHref}
            profileLabel={profileLabel}
            passwordHref={passwordHref}
            side="bottom"
            align="end"
            className="w-56"
            isLoggingOut={logoutMutation.isPending}
            onLogout={() => logoutMutation.mutate()}
          />
        </DropdownMenu>
      </div>
    </header>
  )
}

interface WorkspaceShellProps {
  role: AppShellRole
  children: React.ReactNode
  hideChrome?: boolean
  mainClassName?: string
}

export function WorkspaceShell({
  role,
  children,
  hideChrome = false,
  mainClassName,
}: WorkspaceShellProps) {
  const [headerConfig, setHeaderConfig] = React.useState<RegisteredHeaderConfig | null>(null)
  const contextValue = React.useMemo(() => ({ setHeaderConfig }), [])

  const SidebarComponent =
    role === "admin"
      ? AdminSidebar
      : role === "teacher"
        ? TeacherSidebar
        : StudentSidebar

  return (
    <WorkspaceHeaderContext.Provider value={contextValue}>
      <div
        className={cn(
          "flex min-h-screen",
          hideChrome ? "bg-background" : "bg-surface lg:bg-sidebar"
        )}
      >
        {!hideChrome && <SidebarComponent />}
        <div
          data-slot={!hideChrome ? "workspace-sheet" : undefined}
          className={cn(
            "flex min-w-0 flex-1 flex-col",
            !hideChrome &&
              "overflow-x-clip bg-surface lg:my-2 lg:mr-2 lg:overflow-clip lg:rounded-xl lg:border lg:border-border/80 lg:bg-surface lg:shadow-xs"
          )}
        >
          {!hideChrome && (
            <MobileTopBar role={role} title={headerConfig?.title} />
          )}
          {!hideChrome && headerConfig && (
            <WorkspaceHeaderBar
              breadcrumbs={headerConfig.breadcrumbs}
              title={headerConfig.title}
              actions={headerConfig.actions}
              className="hidden lg:flex lg:rounded-t-xl"
            />
          )}
          <AppShellController role={role} />
          <main
            className={cn(
              "flex-1",
              hideChrome
                ? "overflow-y-auto overflow-x-hidden p-0"
                : "p-4 sm:p-6 lg:p-8",
              mainClassName
            )}
          >
            {children}
          </main>
        </div>
      </div>
    </WorkspaceHeaderContext.Provider>
  )
}
