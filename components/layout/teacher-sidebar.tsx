"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  IconAward,
  IconBook,
  IconFolder,
  IconLayoutDashboard,
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconPencil,
  IconPlus,
  IconShield,
  IconUser,
  IconUsers,
} from "@tabler/icons-react"
import { BrandLogo } from "@/components/layout/brand-logo"
import { SidebarUserFooter } from "@/components/layout/sidebar-user-footer"
import { useSidebarCollapse } from "@/components/layout/use-sidebar-collapse"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useSidebarStore } from "@/stores/sidebar.store"

const navGroups = [
  {
    title: "Tổng quan",
    items: [
      { label: "Dashboard", href: "/teacher", icon: IconLayoutDashboard },
    ],
  },
  {
    title: "Giảng dạy",
    items: [
      { label: "Lớp học", href: "/teacher/classes", icon: IconUser },
      { label: "Học viên", href: "/teacher/students", icon: IconUsers },
      { label: "Đợt giao bài", href: "/teacher/assignments", icon: IconBook },
      { label: "Bài nộp & Chấm điểm", href: "/teacher/submissions", icon: IconAward },
    ],
  },
  {
    title: "Nội dung học liệu",
    items: [
      { label: "Bài luyện tập", href: "/teacher/practices", icon: IconBook },
      { label: "Nhóm bộ đề", href: "/teacher/collections", icon: IconFolder },
      { label: "Đề thi", href: "/teacher/exams", icon: IconPencil },
      { label: "Ngân hàng câu hỏi", href: "/teacher/questions", icon: IconFolder },
      { label: "Thư viện Media", href: "/teacher/media", icon: IconFolder },
    ],
  },
]

interface TeacherSidebarContentProps {
  onNavigate?: () => void
  isMobile?: boolean
}

export function TeacherSidebarContent({ onNavigate, isMobile = false }: TeacherSidebarContentProps) {
  const pathname = usePathname()
  const { collapsed, toggleSidebar } = useSidebarCollapse(isMobile)
  const isAdminUsersActive =
    pathname.startsWith("/admin/users") ||
    pathname.startsWith("/admin/students")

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
            <BrandLogo href="/teacher" />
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

      {/* Quick Action */}
      <div className={cn("border-b border-border", collapsed ? "p-2" : "p-3")}>
        <DropdownMenu>
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <Button
                  className={cn(
                    "font-medium h-9 text-xs rounded-xl",
                    collapsed
                      ? "size-9 p-0 mx-auto flex items-center justify-center"
                      : "w-full justify-start gap-2"
                  )}
                  aria-label="Tạo mới nhanh"
                >
                  <IconPlus size={16} />
                  {!collapsed && <span>Tạo mới nhanh</span>}
                </Button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            {collapsed && (
              <TooltipContent side="right">Tạo mới nhanh</TooltipContent>
            )}
          </Tooltip>
          <DropdownMenuContent align="start" side={collapsed ? "right" : "bottom"} className="w-56">
            <DropdownMenuItem asChild>
              <Link href="/teacher/exams/new" className="cursor-pointer text-xs" onClick={onNavigate}>
                Đề thi mới (Exam)
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/teacher/questions?open=new" className="cursor-pointer text-xs" onClick={onNavigate}>
                Câu hỏi mới (Question)
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/teacher/classes?action=create" className="cursor-pointer text-xs" onClick={onNavigate}>
                Lớp học mới (Class)
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/teacher/assignments?action=assign" className="cursor-pointer text-xs" onClick={onNavigate}>
                Giao bài tập (Assign)
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Navigation Links */}
      <div className={cn("flex-1 overflow-y-auto space-y-4", collapsed ? "px-2 py-3" : "px-3 py-3")}>
        {pathname.startsWith("/admin") && (
          <div className="space-y-1">
            {!collapsed ? (
              <div className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                Quản trị
              </div>
            ) : (
              <Separator className="my-2" />
            )}
            {collapsed ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link
                    href="/admin/users"
                    onClick={onNavigate}
                    className={cn(
                      "flex size-9 mx-auto items-center justify-center rounded-xl text-xs font-medium transition-colors",
                      isAdminUsersActive
                        ? "bg-secondary text-foreground font-semibold"
                        : "text-muted-foreground hover:bg-accent hover:text-foreground"
                    )}
                  >
                    <IconShield size={18} />
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right">Quản trị người dùng</TooltipContent>
              </Tooltip>
            ) : (
              <Link
                href="/admin/users"
                onClick={onNavigate}
                className={cn(
                  "group flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-colors",
                  isAdminUsersActive
                    ? "bg-secondary text-foreground font-semibold"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                <div className="flex items-center gap-2.5">
                  <IconShield size={16} className="text-muted-foreground" />
                  <span>Người dùng</span>
                </div>
              </Link>
            )}
          </div>
        )}

        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            {!collapsed ? (
              <div className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                {group.title}
              </div>
            ) : (
              <Separator className="my-2 opacity-50" />
            )}
            {group.items.map((item) => {
              const isActive =
                item.href === "/teacher"
                  ? pathname === "/teacher"
                  : pathname.startsWith(item.href)

              if (collapsed) {
                return (
                  <Tooltip key={item.href}>
                    <TooltipTrigger asChild>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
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
                    </TooltipContent>
                  </Tooltip>
                )
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={cn(
                    "group flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-colors",
                    isActive
                      ? "bg-secondary text-foreground font-semibold"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <item.icon size={16} className={cn(
                        "transition-colors shrink-0",
                        isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                      )} />
                    <span>{item.label}</span>
                  </div>
                </Link>
              )
            })}
          </div>
        ))}
      </div>

      {/* User profile footer */}
      <SidebarUserFooter
        collapsed={collapsed}
        isProfileActive={pathname.startsWith("/teacher/settings")}
        profileHref="/teacher/settings"
        profileLabel="Cài đặt & Hồ sơ"
        passwordHref="/teacher/settings#password"
        subtitle="Giáo viên phụ trách"
        collapsedHint="Bấm để mở menu tài khoản"
        onNavigate={onNavigate}
      />
    </div>
  )
}

export function TeacherSidebar() {
  const { isCollapsed } = useSidebarStore()

  return (
    <aside
      className={cn(
        "hidden lg:flex sticky top-0 h-screen flex-col border-r border-border bg-sidebar text-sidebar-foreground shrink-0 transition-[width] duration-200 ease-in-out",
        isCollapsed ? "w-16" : "w-64"
      )}
    >
      <TeacherSidebarContent />
    </aside>
  )
}
