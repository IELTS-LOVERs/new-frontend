"use client"

import Link from "next/link"
import {
  IconDots,
  IconKey,
  IconLogout,
  IconUser,
} from "@tabler/icons-react"
import { UserAvatar } from "@/components/shared/user-avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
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

interface UserAccountMenuContentProps {
  fullName?: string
  email?: string
  avatarUrl?: string | null
  profileHref: string
  profileLabel: string
  passwordHref: string
  side: "right" | "top"
  align: "end" | "start"
  className: string
  isLoggingOut: boolean
  onNavigate?: () => void
  onLogout: () => void
}

function UserAccountMenuContent({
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
  return (
    <DropdownMenuContent
      side={side}
      align={align}
      className={cn("p-1.5 shadow-xl border-border bg-popover", className)}
    >
      <div className="flex items-center gap-2.5 p-2 border-b border-border mb-1">
        <UserAvatar
          fullName={fullName}
          avatarUrl={avatarUrl}
          size="sm"
        />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-xs font-semibold truncate text-foreground">
            {fullName ?? ""}
          </p>
          <p className="text-[10px] text-muted-foreground truncate font-mono mt-0.5">
            {email ?? ""}
          </p>
        </div>
      </div>

      <DropdownMenuItem asChild className="gap-2 cursor-pointer text-xs" onClick={() => onNavigate?.()}>
        <Link href={profileHref}>
          <IconUser size={15} />
          <span>{profileLabel}</span>
        </Link>
      </DropdownMenuItem>

      <DropdownMenuItem asChild className="gap-2 cursor-pointer text-xs" onClick={() => onNavigate?.()}>
        <Link href={passwordHref}>
          <IconKey size={15} />
          <span>Đổi mật khẩu</span>
        </Link>
      </DropdownMenuItem>

      <DropdownMenuSeparator />

      <DropdownMenuItem
        onClick={() => {
          onNavigate?.()
          onLogout()
        }}
        disabled={isLoggingOut}
        className="gap-2 cursor-pointer text-xs text-destructive focus:text-destructive focus:bg-destructive/10"
      >
        <IconLogout size={15} />
        <span>Đăng xuất</span>
      </DropdownMenuItem>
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
    <div className={cn("border-t border-border", collapsed ? "p-2" : "p-3")}>
      {collapsed ? (
        <DropdownMenu>
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className={cn(
                    "flex size-9 items-center justify-center rounded-xl transition-all mx-auto",
                    isProfileActive
                      ? "ring-2 ring-primary"
                      : "hover:opacity-90"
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
              <p className="font-medium text-xs">{user?.fullName ?? ""}</p>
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
                "group flex w-full items-center justify-between gap-2.5 rounded-xl p-2 text-left transition-all hover:bg-muted/70",
                isProfileActive
                  ? "bg-secondary text-foreground ring-1 ring-border"
                  : "bg-muted/40 text-foreground"
              )}
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <UserAvatar
                  fullName={user?.fullName}
                  avatarUrl={user?.avatarUrl}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium truncate leading-tight text-foreground group-hover:text-primary transition-colors">
                    {user?.fullName ?? ""}
                  </p>
                  <p className="text-[11px] text-muted-foreground truncate leading-tight mt-0.5">
                    {subtitle}
                  </p>
                </div>
              </div>
              <IconDots size={16} className="text-muted-foreground group-hover:text-foreground shrink-0 transition-colors" />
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
