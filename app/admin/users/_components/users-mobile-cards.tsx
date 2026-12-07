"use client"

import { UserAvatar } from "@/components/shared/user-avatar"
import type { LifecycleTargetUser } from "@/components/shared/user-lifecycle-dialogs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { AccountTier, User, UserStatus } from "@/lib/api/types"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import { formatDateShort } from "@/lib/format"
import { IconAlertTriangle, IconCrown } from "@tabler/icons-react"
import { ROLE_LABEL, STATUS_LABEL, USER_ROLE_BADGE } from "../user-helpers"
import { UserRowActions } from "./user-row-actions"

export function getUserStatusBadgeVariant(
  status: UserStatus
): "success" | "pending" | "destructive" | "categoryGray" {
  if (status === "active") return "success"
  if (status === "pending") return "pending"
  if (status === "suspended" || status === "rejected") return "destructive"
  return "categoryGray"
}

export interface UsersMobileCardsProps {
  users: User[]
  page: number
  totalPages: number
  totalUsers: number
  isApprovePending: boolean
  isTierPending: boolean
  isStatusPending: boolean
  onPageChange: (nextPage: number) => void
  onQuickApprove: (user: User, tier: AccountTier) => void
  onToggleTier: (user: User) => void
  onOpenWarnings: (target: LifecycleTargetUser) => void
  onOpenTeacherPermission?: (user: User) => void
  onOpenResetPassword: (user: User) => void
  onOpenRevokeSessions: (user: User) => void
  onOpenSuspend: (user: User) => void
  onActivate: (user: User) => void
  onOpenReject: (target: LifecycleTargetUser) => void
  onOpenDelete: (target: LifecycleTargetUser) => void
}

export function UsersMobileCards({
  users,
  page,
  totalPages,
  totalUsers,
  onPageChange,
  ...actionProps
}: UsersMobileCardsProps) {
  return (
    <div className="flex flex-col gap-3 md:hidden" data-testid="users-mobile-cards">
      {users.map((u) => {
        const tier = u.accountTier ?? "free"
        const warningsCount = u.warningCount ?? 0
        return (
          <article key={u.id} className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <UserAvatar fullName={u.fullName} avatarUrl={u.avatarUrl} size="sm" />
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-sm font-medium text-foreground">{u.fullName}</span>
                  <span className="truncate font-mono text-xs text-muted-foreground">{u.email}</span>
                </div>
              </div>
              <Badge variant={getUserStatusBadgeVariant(u.status)} withDot>
                {STATUS_LABEL[u.status] ?? u.status}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <Badge
                variant={USER_ROLE_BADGE[u.role]}
                className="font-normal"
              >
                {ROLE_LABEL[u.role]}
              </Badge>
              {u.role === "teacher" && u.teacherProfile?.mode === "grader" && (
                <Badge variant="secondary" className="h-5 px-1.5 text-[11px]">
                  Chuyên chấm bài
                </Badge>
              )}
              {ENABLE_PREMIUM_TIERS && u.role === "student" && (
                <Badge variant={tier === "premium" ? "default" : "outline"} className="gap-1">
                  {tier === "premium" && <IconCrown size={11} aria-hidden />}
                  <span>{tier === "premium" ? "Nâng cao" : "Cơ bản"}</span>
                </Badge>
              )}
              {u.pendingClassCode && (
                <Badge variant="outline" className="font-mono text-[11px]">
                  Mã lớp: {u.pendingClassCode}
                </Badge>
              )}
              {u.role === "student" && warningsCount > 0 && (
                <button
                  type="button"
                  onClick={() => actionProps.onOpenWarnings({ id: u.id, fullName: u.fullName, email: u.email })}
                  className="inline-flex items-center gap-1 rounded-md bg-[var(--warning-bg)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--warning)] tabular-nums"
                >
                  <IconAlertTriangle size={11} aria-hidden />
                  <span>{warningsCount} cảnh cáo</span>
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5">
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {formatDateShort(u.createdAt)}
              </span>
              <UserRowActions user={u} {...actionProps} />
            </div>
          </article>
        )
      })}

      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-lg border border-border bg-surface px-3.5 py-2.5">
          <p className="text-xs text-muted-foreground tabular-nums">
            <span className="font-mono font-semibold text-foreground">{page}</span>/
            <span className="font-mono">{totalPages}</span> · <span className="font-mono">{totalUsers}</span>
          </p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
              Trang trước
            </Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
              Trang sau
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
