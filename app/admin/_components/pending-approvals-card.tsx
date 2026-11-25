"use client"

import Link from "next/link"
import { EmptyState } from "@/components/shared/empty-state"
import { QueryError } from "@/components/shared/query-states"
import { UserAvatar } from "@/components/shared/user-avatar"
import type { LifecycleTargetUser } from "@/components/shared/user-lifecycle-dialogs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { AccountTier, User } from "@/lib/api/types"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import { formatDateShort } from "@/lib/format"
import { IconCheck, IconCrown, IconUserCheck, IconX } from "@tabler/icons-react"
import { ROLE_LABEL } from "../users/user-helpers"

export interface PendingApprovalsCardProps {
  users: User[]
  totalPending: number
  isLoading: boolean
  isError: boolean
  error: unknown
  isApprovePending: boolean
  onRetry: () => void
  onApprove: (user: User, tier: AccountTier) => void
  onReject: (target: LifecycleTargetUser) => void
}

export function PendingApprovalsCard({
  users,
  totalPending,
  isLoading,
  isError,
  error,
  isApprovePending,
  onRetry,
  onApprove,
  onReject,
}: PendingApprovalsCardProps) {
  return (
    <Card>
      <CardHeader hasAction>
        <div className="min-w-0 flex flex-col gap-1">
          <CardTitle>Tài khoản chờ duyệt</CardTitle>
          <CardDescription>Phê duyệt nhanh đăng ký mới trong hệ thống</CardDescription>
        </div>
        <CardAction>
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/users?status=pending">
              {totalPending > users.length
                ? `Xem tất cả (${totalPending})`
                : "Xem tất cả"}
            </Link>
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="flex flex-col gap-2.5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-14 w-full rounded-xl" />
            ))}
          </div>
        ) : isError ? (
          <QueryError
            error={error}
            onRetry={onRetry}
            fallbackMessage="Không tải được danh sách tài khoản chờ duyệt."
          />
        ) : users.length === 0 ? (
          <EmptyState
            icon={IconUserCheck}
            title="Không có tài khoản chờ duyệt"
            description="Tất cả yêu cầu đăng ký tài khoản đã được xử lý."
          />
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {users.map((u) => (
              <li
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <UserAvatar fullName={u.fullName} avatarUrl={u.avatarUrl} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-sm font-medium text-foreground">
                        {u.fullName}
                      </span>
                      <Badge variant="outline" className="h-5 px-1.5 text-[11px] font-normal">
                        {ROLE_LABEL[u.role]}
                      </Badge>
                      {u.pendingClassCode && (
                        <Badge variant="secondary" className="h-5 px-1.5 font-mono text-[11px]">
                          {u.pendingClassCode}
                        </Badge>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="truncate font-mono">{u.email}</span>
                      {u.createdAt && (
                        <span className="font-mono tabular-nums">
                          · {formatDateShort(u.createdAt)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {ENABLE_PREMIUM_TIERS ? (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 px-2.5 text-xs font-medium text-[var(--success)] border-[var(--brand-green-border)] hover:bg-[var(--success-bg)]"
                        disabled={isApprovePending}
                        onClick={() => onApprove(u, "free")}
                      >
                        Free
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        className="h-7 gap-1 px-2.5 text-xs font-medium"
                        disabled={isApprovePending}
                        onClick={() => onApprove(u, "premium")}
                      >
                        <IconCrown size={12} aria-hidden />
                        Pro
                      </Button>
                    </>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 gap-1 px-2.5 text-xs font-medium text-[var(--success)] border-[var(--brand-green-border)] hover:bg-[var(--success-bg)]"
                      disabled={isApprovePending}
                      onClick={() => onApprove(u, "free")}
                    >
                      <IconCheck size={13} aria-hidden />
                      Duyệt
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    className="size-7 text-destructive hover:bg-destructive/10"
                    aria-label={`Từ chối ${u.fullName}`}
                    title="Từ chối"
                    disabled={isApprovePending}
                    onClick={() =>
                      onReject({
                        id: u.id,
                        fullName: u.fullName,
                        email: u.email,
                        role: u.role,
                      })
                    }
                  >
                    <IconX size={14} aria-hidden />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
