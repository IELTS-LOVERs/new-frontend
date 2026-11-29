"use client"

import Link from "next/link"
import { useTheme } from "next-themes"
import {
  IconDots,
  IconKey,
  IconLogout,
  IconMoon,
  IconSun,
  IconUser,
} from "@tabler/icons-react"
import { UserAvatar } from "@/components/shared/user-avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useAuthStore } from "@/stores/auth.store"
import { useLogoutMutation } from "@/hooks/use-auth"
import { cn } from "@/lib/utils"

interface SidebarUserFooterProps {
  collapsed: boolean
  isProfileActive: boolean
  profileHref: string
  profileLabel: string
  passwordHref: string
  subtitle: string
  collapsedHint: string
  onNavigate?: () => void
}

export interface UserAccountMenuContentProps {
  fullName?: string
  email?: string
  avatarUrl?: string | null
  profileHref: string
  profileLabel: string
  passwordHref: string
  side: "right" | "top" | "bottom"
  align: "end" | "start"
  className?: string
  isLoggingOut: boolean
  onNavigate?: () => void
  onLogout: () => void
}

export function UserAccountMenuContent({
  fullName,
  email,
  avatarUrl,
  profileHref,
  profileLabel,
  passwordHref,
  side,
  align,
  className,
  isLoggingOut,
  onNavigate,
  onLogout,
}: UserAccountMenuContentProps) {
  const { resolvedTheme, setTheme } = useTheme()
  const isDark = resolvedTheme === "dark"

  return (
    <DropdownMenuContent
      side={side}
      align={align}
      className={cn(
        "rounded-lg border-border bg-popover p-1.5 shadow-[var(--elevation-popover)]",
        className
      )}
    >
      <div className="mb-1 flex items-center gap-2.5 border-b border-border p-2">
        <UserAvatar
          fullName={fullName}
          avatarUrl={avatarUrl}
          size="sm"
        />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-xs font-semibold text-foreground">
            {fullName ?? ""}
          </p>
          <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
            {email ?? ""}
          </p>
        </div>
      </div>

      <DropdownMenuGroup>
        <DropdownMenuItem
          asChild
          className="cursor-pointer text-xs"
          onSelect={() => onNavigate?.()}
        >
          <Link href={profileHref}>
            <IconUser />
            <span>{profileLabel}</span>
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem
          asChild
          className="cursor-pointer text-xs"
          onSelect={() => onNavigate?.()}
        >
          <Link href={passwordHref}>
            <IconKey />
            <span>Đổi mật khẩu</span>
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem
          onSelect={(event) => {
            event.preventDefault()
            setTheme(isDark ? "light" : "dark")
          }}
          className="cursor-pointer justify-between text-xs"
          aria-label="Chuyển giao diện Sáng hoặc Tối"
        >
          <span className="flex items-center gap-2">
            {isDark ? <IconSun /> : <IconMoon />}
            <span>Giao diện</span>
          </span>
          <span className="font-sans text-[11px] font-medium text-muted-foreground">
            {isDark ? "Tối" : "Sáng"}
          </span>
        </DropdownMenuItem>
      </DropdownMenuGroup>

      <DropdownMenuSeparator />

      <DropdownMenuGroup>
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => {
            onNavigate?.()
            onLogout()
          }}
          disabled={isLoggingOut}
          className="cursor-pointer text-xs font-medium"
        >
          <IconLogout />
          <span>Đăng xuất</span>
        </DropdownMenuItem>
      </DropdownMenuGroup>
    </DropdownMenuContent>
  )
}

export function SidebarUserFooter({
  collapsed,
  isProfileActive,
  profileHref,
  profileLabel,
  passwordHref,
  subtitle,
  collapsedHint,
  onNavigate,
}: SidebarUserFooterProps) {
  const user = useAuthStore((s) => s.user)
  const logoutMutation = useLogoutMutation()

  return (
    <div className={cn("border-t border-border", collapsed ? "p-2" : "p-2.5")}>
      {collapsed ? (
        <DropdownMenu>
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Tài khoản và cài đặt"
                  className={cn(
                    "mx-auto flex size-9 items-center justify-center rounded-md transition-colors",
                    isProfileActive
                      ? "ring-2 ring-primary"
                      : "hover:bg-accent"
                  )}
                >
                  <UserAvatar
                    fullName={user?.fullName}
                    avatarUrl={user?.avatarUrl}
                    size="sm"
                  />
                </button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent side="right">
              <p className="text-xs font-medium">{user?.fullName ?? ""}</p>
              <p className="text-[10px] text-muted-foreground">{collapsedHint}</p>
            </TooltipContent>
          </Tooltip>
          <UserAccountMenuContent
            fullName={user?.fullName}
            email={user?.email}
            avatarUrl={user?.avatarUrl}
            profileHref={profileHref}
            profileLabel={profileLabel}
            passwordHref={passwordHref}
            side="right"
            align="end"
            className="w-56"
            isLoggingOut={logoutMutation.isPending}
            onNavigate={onNavigate}
            onLogout={() => logoutMutation.mutate()}
          />
        </DropdownMenu>
      ) : (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={cn(
                "group flex w-full items-center justify-between gap-2.5 rounded-md border p-2 text-left transition-colors hover:bg-accent",
                isProfileActive
                  ? "border-border bg-surface text-foreground shadow-[var(--elevation-card)]"
                  : "border-transparent bg-transparent text-foreground"
              )}
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <UserAvatar
                  fullName={user?.fullName}
                  avatarUrl={user?.avatarUrl}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium leading-tight text-foreground transition-colors group-hover:text-primary">
                    {user?.fullName ?? ""}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] leading-tight text-muted-foreground tabular-nums">
                    {subtitle}
                  </p>
                </div>
              </div>
              <IconDots className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" />
            </button>
          </DropdownMenuTrigger>
          <UserAccountMenuContent
            fullName={user?.fullName}
            email={user?.email}
            avatarUrl={user?.avatarUrl}
            profileHref={profileHref}
            profileLabel={profileLabel}
            passwordHref={passwordHref}
            side="top"
            align="start"
            className="w-60"
            isLoggingOut={logoutMutation.isPending}
            onNavigate={onNavigate}
            onLogout={() => logoutMutation.mutate()}
          />
        </DropdownMenu>
      )}
    </div>
  )
}
