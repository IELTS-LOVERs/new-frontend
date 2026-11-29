"use client"

import Link from "next/link"
import { useState } from "react"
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
  const [now] = useState(() => Date.now())
  return (
    <Card data-testid="admin-pending-approvals-card">
      <CardHeader hasAction>
        <div className="flex min-w-0 flex-col gap-1">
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
              <Skeleton key={idx} className="h-14 w-full rounded-lg" />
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
            {users.map((u) => {
              const age = u.createdAt ? Math.max(0, Math.floor((now - Date.parse(u.createdAt)) / 3_600_000)) : null
              return (
              <li
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <UserAvatar fullName={u.fullName} avatarUrl={u.avatarUrl} size="sm" />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-sm font-medium text-foreground">
                        {u.fullName}
                      </span>
                      <Badge variant="categoryBlue" className="h-5 px-1.5 text-[11px] font-normal">
                        {ROLE_LABEL[u.role]}
                      </Badge>
                      {u.pendingClassCode && (
                        <Badge variant="secondary" className="h-5 px-1.5 font-mono text-[11px]">
                          {u.pendingClassCode}
                        </Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="truncate">{u.email}</span>
                      {age != null && (
                        <Badge variant={age > 24 ? "warning" : "categoryGray"} className="tabular-nums">
                          {age > 24 ? "Quá hạn · " : ""}{age ? `Chờ ${age} giờ` : "Chờ dưới 1 giờ"}
                        </Badge>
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
                        className="h-7 border-[var(--brand-green-border)] px-2.5 text-xs font-medium text-[var(--success)] hover:bg-[var(--success-bg)]"
                        disabled={isApprovePending}
                        onClick={() => onApprove(u, "free")}
                      >
                        Cơ bản
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="default"
                        className="h-7 px-2.5 text-xs font-medium"
                        disabled={isApprovePending}
                        onClick={() => onApprove(u, "premium")}
                      >
                        <IconCrown data-icon="inline-start" aria-hidden />
                        <span>Nâng cao</span>
                      </Button>
                    </>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 border-[var(--brand-green-border)] px-2.5 text-xs font-medium text-[var(--success)] hover:bg-[var(--success-bg)]"
                      disabled={isApprovePending}
                      onClick={() => onApprove(u, "free")}
                    >
                      <IconCheck data-icon="inline-start" aria-hidden />
                      <span>Duyệt tài khoản</span>
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    className="size-7 text-destructive hover:bg-[var(--danger-bg)]"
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
                    <IconX aria-hidden />
                  </Button>
                </div>
              </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
