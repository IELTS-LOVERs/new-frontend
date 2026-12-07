"use client"

import { UserAvatar } from "@/components/shared/user-avatar"
import type { LifecycleTargetUser } from "@/components/shared/user-lifecycle-dialogs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { AccountTier, User } from "@/lib/api/types"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import { formatDateShort } from "@/lib/format"
import { IconAlertTriangle, IconCrown } from "@tabler/icons-react"
import { ROLE_LABEL, STATUS_LABEL, USER_ROLE_BADGE } from "../user-helpers"
import { UserRowActions } from "./user-row-actions"
import { getUserStatusBadgeVariant, UsersMobileCards } from "./users-mobile-cards"

export interface UsersTableProps {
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

export function UsersTable(props: UsersTableProps) {
  const {
    users,
    page,
    totalPages,
    totalUsers,
    isApprovePending,
    isTierPending,
    isStatusPending,
    onPageChange,
    onQuickApprove,
    onToggleTier,
    onOpenWarnings,
    onOpenTeacherPermission,
    onOpenResetPassword,
    onOpenRevokeSessions,
    onOpenSuspend,
    onActivate,
    onOpenReject,
    onOpenDelete,
  } = props

  return (
    <>
      <div
        data-testid="users-table"
        className="hidden overflow-hidden rounded-lg border border-border bg-surface md:block"
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Người dùng</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>{ENABLE_PREMIUM_TIERS ? "Vai trò & Hạng" : "Vai trò"}</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Ngày tạo</TableHead>
              <TableHead className="w-40 text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => {
              const tier = u.accountTier ?? "free"
              const warningsCount = u.warningCount ?? 0
              return (
                <TableRow key={u.id}>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <UserAvatar
                        fullName={u.fullName}
                        avatarUrl={u.avatarUrl}
                        size="sm"
                      />
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <span className="font-medium text-foreground">{u.fullName}</span>
                        {u.pendingClassCode && (
                          <Badge variant="outline" className="h-5 px-1.5 font-mono text-[11px]">
                            Mã lớp: {u.pendingClassCode}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {u.email}
                  </TableCell>
                  <TableCell>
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
                        <Badge
                          variant={tier === "premium" ? "default" : "outline"}
                          className="h-5 gap-1 px-1.5 text-[11px]"
                        >
                          {tier === "premium" && <IconCrown size={11} aria-hidden />}
                          <span>{tier === "premium" ? "Nâng cao" : "Cơ bản"}</span>
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={getUserStatusBadgeVariant(u.status)} withDot>
                        {STATUS_LABEL[u.status] ?? u.status}
                      </Badge>
                      {u.role === "student" && warningsCount > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenWarnings({
                              id: u.id,
                              fullName: u.fullName,
                              email: u.email,
                            })
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[var(--warning-bg)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--warning)] tabular-nums transition-opacity hover:opacity-90"
                          title="Xem lịch sử cảnh cáo"
                        >
                          <IconAlertTriangle size={11} aria-hidden />
                          <span>{warningsCount}</span>
                        </button>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                    {formatDateShort(u.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <UserRowActions
                      user={u}
                      isApprovePending={isApprovePending}
                      isTierPending={isTierPending}
                      isStatusPending={isStatusPending}
                      onQuickApprove={onQuickApprove}
                      onToggleTier={onToggleTier}
                      onOpenWarnings={onOpenWarnings}
                      onOpenTeacherPermission={onOpenTeacherPermission}
                      onOpenResetPassword={onOpenResetPassword}
                      onOpenRevokeSessions={onOpenRevokeSessions}
                      onOpenSuspend={onOpenSuspend}
                      onActivate={onActivate}
                      onOpenReject={onOpenReject}
                      onOpenDelete={onOpenDelete}
                    />
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-border px-4 py-2.5">
            <p className="text-xs text-muted-foreground tabular-nums">
              Trang <span className="font-mono font-semibold text-foreground">{page}</span>/
              <span className="font-mono">{totalPages}</span> ·{" "}
              <span className="font-mono">{totalUsers}</span> người dùng
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                disabled={page <= 1}
                title={page <= 1 ? "Đang ở trang đầu" : undefined}
                onClick={() => onPageChange(page - 1)}
              >
                Trang trước
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                disabled={page >= totalPages}
                title={page >= totalPages ? "Đang ở trang cuối" : undefined}
                onClick={() => onPageChange(page + 1)}
              >
                Trang sau
              </Button>
            </div>
          </div>
        )}
      </div>

      <UsersMobileCards {...props} />
    </>
  )
}
