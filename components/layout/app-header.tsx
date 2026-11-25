"use client"

import * as React from "react"
import Link from "next/link"
import { useTheme } from "next-themes"
import { usePathname } from "next/navigation"
import {
  IconKey,
  IconLogout,
  IconMenu2,
  IconMoon,
  IconSearch,
  IconSun,
  IconUser,
} from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { CommandPalette } from "@/components/layout/command-palette"
import { OfflineBanner } from "@/components/layout/offline-banner"
import { ResumeBanner } from "@/components/layout/resume-banner"
import { useAuthStore } from "@/stores/auth.store"
import { useSidebarStore } from "@/stores/sidebar.store"
import { useLogoutMutation } from "@/hooks/use-auth"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { TeacherSidebarContent } from "@/components/layout/teacher-sidebar"
import { StudentSidebarContent } from "@/components/layout/student-sidebar"
import { UserAvatar } from "@/components/shared/user-avatar"
import { cn } from "@/lib/utils"

interface AppHeaderProps {
  title?: string
  subtitle?: string
  children?: React.ReactNode
}

export function AppHeader({ title, subtitle, children }: AppHeaderProps) {
  const { theme, setTheme } = useTheme()
  const pathname = usePathname()
  const { user } = useAuthStore()
  const logoutMutation = useLogoutMutation()
  const [paletteOpen, setPaletteOpen] = React.useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)

  const isTeacherPath = pathname.startsWith("/teacher") || pathname.startsWith("/admin")

  const { toggleSidebar } = useSidebarStore()

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      }
      const target = e.target as HTMLElement | null
      const isTyping =
        !!target &&
        (target.isContentEditable ||
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b" && !isTyping) {
        e.preventDefault()
        toggleSidebar()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [toggleSidebar])

  const profileHref = isTeacherPath ? "/teacher/settings" : "/student/profile"
  const passwordHref = isTeacherPath ? "/teacher/settings#password" : "/student/profile#password"

  return (
    <>
      <header className="sticky top-0 z-20 flex h-14 w-full items-center justify-between border-b border-border bg-background/95 px-4 sm:px-6 lg:px-8 backdrop-blur-sm">
        <div className="flex items-center gap-3 min-w-0">
          {/* Mobile Drawer Menu trigger (cho cả Teacher và Student) */}
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className={cn(
                  "size-8 text-foreground hover:bg-muted shrink-0",
                  isTeacherPath ? "lg:hidden" : "md:hidden"
                )}
                aria-label="Mở menu điều hướng"
              >
                <IconMenu2 size={18} />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-72 sm:w-80">
              {isTeacherPath ? (
                <TeacherSidebarContent onNavigate={() => setMobileMenuOpen(false)} isMobile />
              ) : (
                <StudentSidebarContent onNavigate={() => setMobileMenuOpen(false)} isMobile />
              )}
            </SheetContent>
          </Sheet>

          {title && (
            <div className="min-w-0 truncate">
              <h1 className="font-heading text-sm sm:text-base font-semibold text-foreground truncate leading-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-muted-foreground truncate leading-tight mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {children}

          {/* Command palette trigger */}
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="hidden h-9 items-center gap-2 rounded-xl border border-border bg-muted/40 px-3 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:flex"
            title="Mở bảng lệnh nhanh (Ctrl/⌘ + K)"
          >
            <IconSearch size={14} />
            <span className="w-24 text-left">Tìm kiếm…</span>
            <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px]">
              ⌘K
            </kbd>
          </button>

          {/* Theme Toggle */}
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground hover:text-foreground"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label="Chuyển giao diện sáng/tối"
          >
            {theme === "dark" ? <IconSun size={16} /> : <IconMoon size={16} />}
          </Button>

          {/* Mobile Profile & Logout Dropdown (Đặc biệt tiện lợi khi dùng điện thoại) */}
          <div className={cn(isTeacherPath ? "lg:hidden" : "md:hidden")}>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="rounded-lg ring-1 ring-border hover:opacity-90 transition-opacity"
                  aria-label="Tài khoản và đăng xuất"
                >
                  <UserAvatar
                    fullName={user?.fullName}
                    avatarUrl={user?.avatarUrl}
                    size="sm"
                  />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side="bottom"
                align="end"
                className="w-56 p-1.5 shadow-xl border-border bg-popover"
              >
                <div className="flex items-center gap-2.5 p-2 border-b border-border mb-1">
                  <UserAvatar
                    fullName={user?.fullName}
                    avatarUrl={user?.avatarUrl}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="text-xs font-semibold truncate text-foreground">
                      {user?.fullName}
                    </p>
                    <p className="text-[10px] text-muted-foreground truncate font-mono mt-0.5">
                      {user?.email}
                    </p>
                  </div>
                </div>

                <DropdownMenuItem asChild className="gap-2 cursor-pointer text-xs">
                  <Link href={profileHref}>
                    <IconUser size={15} />
                    <span>Hồ sơ của tôi</span>
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuItem asChild className="gap-2 cursor-pointer text-xs">
                  <Link href={passwordHref}>
                    <IconKey size={15} />
                    <span>Đổi mật khẩu</span>
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  onClick={() => logoutMutation.mutate()}
                  disabled={logoutMutation.isPending}
                  className="gap-2 cursor-pointer text-xs text-destructive focus:text-destructive focus:bg-destructive/10 font-medium"
                >
                  <IconLogout size={15} />
                  <span>Đăng xuất</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>
      <OfflineBanner />
      <ResumeBanner />
      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        isTeacher={isTeacherPath}
      />
    </>
  )
}
