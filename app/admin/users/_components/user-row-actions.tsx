"use client"

import Link from "next/link"
import type { LifecycleTargetUser } from "@/components/shared/user-lifecycle-dialogs"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { AccountTier, User } from "@/lib/api/types"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import {
  IconAlertTriangle,
  IconChartBar,
  IconCheck,
  IconCrown,
  IconDots,
  IconKey,
  IconLock,
  IconLogout,
  IconShieldCog,
  IconTrash,
  IconUserCog,
  IconX,
} from "@tabler/icons-react"

export interface UserRowActionsProps {
  user: User
  isApprovePending: boolean
  isTierPending: boolean
  isStatusPending: boolean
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

export function UserRowActions(p: UserRowActionsProps) {
  const { user: u } = p
  const tier = u.accountTier ?? "free"
  const warningsCount = u.warningCount ?? 0

  if (u.status === "pending") {
    return (
      <div className="flex items-center justify-end gap-1">
        {ENABLE_PREMIUM_TIERS ? (
          <>
            <Button type="button" size="sm" variant="outline" className="h-7 border-[var(--brand-green-border)] px-2 text-xs font-medium text-[var(--success)] hover:bg-[var(--success-bg)]" disabled={p.isApprovePending} onClick={() => p.onQuickApprove(u, "free")}>
              Cơ bản
            </Button>
            <Button type="button" size="sm" variant="default" className="h-7 px-2 text-xs font-medium" disabled={p.isApprovePending} onClick={() => p.onQuickApprove(u, "premium")}>
              <IconCrown data-icon="inline-start" aria-hidden />
              <span>Nâng cao</span>
            </Button>
          </>
        ) : (
          <Button type="button" size="sm" variant="outline" className="h-7 border-[var(--brand-green-border)] px-2.5 text-xs font-medium text-[var(--success)] hover:bg-[var(--success-bg)]" disabled={p.isApprovePending} onClick={() => p.onQuickApprove(u, "free")}>
            <IconCheck data-icon="inline-start" aria-hidden />
            <span>Duyệt tài khoản</span>
          </Button>
        )}
        <Button type="button" size="icon-sm" variant="ghost" className="size-7 text-destructive hover:bg-[var(--danger-bg)]" aria-label={`Từ chối ${u.fullName}`} title="Từ chối" disabled={p.isApprovePending} onClick={() => p.onOpenReject({ id: u.id, fullName: u.fullName, email: u.email, role: u.role })}>
          <IconX aria-hidden />
        </Button>
      </div>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={`Thao tác với ${u.fullName}`}>
          <IconDots aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        {u.role === "student" && (
          <>
            <DropdownMenuGroup>
              <DropdownMenuItem asChild>
                <Link href={`/admin/students/${u.id}/progress`}>
                  <IconChartBar aria-hidden /> <span>Xem tiến độ</span>
                </Link>
              </DropdownMenuItem>
              {ENABLE_PREMIUM_TIERS && (
                <DropdownMenuItem onClick={() => p.onToggleTier(u)} disabled={p.isTierPending}>
                  <IconCrown aria-hidden />
                  <span>{tier === "premium" ? "Chuyển về Tài khoản Cơ bản" : "Nâng cấp Tài khoản Nâng cao"}</span>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => p.onOpenWarnings({ id: u.id, fullName: u.fullName, email: u.email })}>
                <IconAlertTriangle aria-hidden /> <span>Cảnh cáo ({warningsCount})</span>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
          </>
        )}
        {u.role === "teacher" && p.onOpenTeacherPermission && (
          <>
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={() => p.onOpenTeacherPermission?.(u)}>
                <IconShieldCog aria-hidden /> <span>Phân quyền giáo viên</span>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => p.onOpenResetPassword(u)}>
            <IconKey aria-hidden /> <span>Đặt lại mật khẩu</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => p.onOpenRevokeSessions(u)}>
            <IconLogout aria-hidden /> <span>Đăng xuất mọi thiết bị</span>
          </DropdownMenuItem>
          {u.status === "active" ? (
            <DropdownMenuItem variant="destructive" onClick={() => p.onOpenSuspend(u)}>
              <IconLock aria-hidden /> <span>Khoá tài khoản</span>
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem disabled={p.isStatusPending} onClick={() => p.onActivate(u)}>
              <IconUserCog aria-hidden /> <span>Kích hoạt lại</span>
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>
        {u.role !== "admin" && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                variant="destructive"
                onClick={() => p.onOpenDelete({ id: u.id, fullName: u.fullName, email: u.email, role: u.role })}
              >
                <IconTrash aria-hidden /> <span>Xoá tài khoản</span>
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
