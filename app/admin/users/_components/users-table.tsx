"use client"

import Link from "next/link"
import { UserAvatar } from "@/components/shared/user-avatar"
import type { LifecycleTargetUser } from "@/components/shared/user-lifecycle-dialogs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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
import { cn } from "@/lib/utils"
import {
  IconAlertTriangle,
  IconChartBar,
  IconCrown,
  IconDots,
  IconKey,
  IconLock,
  IconLogout,
  IconTrash,
  IconUserCog,
  IconX,
} from "@tabler/icons-react"
import { ROLE_LABEL, STATUS_LABEL } from "../user-helpers"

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
  onOpenResetPassword: (user: User) => void
  onOpenRevokeSessions: (user: User) => void
  onOpenSuspend: (user: User) => void
  onActivate: (user: User) => void
  onOpenReject: (target: LifecycleTargetUser) => void
  onOpenDelete: (target: LifecycleTargetUser) => void
}

export function UsersTable({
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
  onOpenResetPassword,
  onOpenRevokeSessions,
  onOpenSuspend,
  onActivate,
  onOpenReject,
  onOpenDelete,
}: UsersTableProps) {
  return (
    <>
      <Card className="border-border shadow-xs">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Người dùng</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>{ENABLE_PREMIUM_TIERS ? "Vai trò & Gói" : "Vai trò"}</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Ngày tạo</TableHead>
                <TableHead className="w-36 text-right">Thao tác</TableHead>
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
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-medium text-foreground">{u.fullName}</span>
                            {u.pendingClassCode && (
                              <Badge variant="outline" className="h-4 px-1.5 font-mono text-[10px]">
                                Mã lớp: {u.pendingClassCode}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{u.email}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Badge
                          variant={
                            u.role === "admin"
                              ? "default"
                              : u.role === "teacher"
                                ? "secondary"
                                : "outline"
                          }
                          className="font-normal"
                        >
                          {ROLE_LABEL[u.role]}
                        </Badge>
                        {ENABLE_PREMIUM_TIERS && u.role === "student" && (
                          <Badge
                            variant={tier === "premium" ? "default" : "outline"}
                            className="h-5 px-1.5 text-[10px] gap-0.5"
                          >
                            {tier === "premium" && <IconCrown size={10} />}
                            {tier === "premium" ? "PRO" : "FREE"}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              "size-2 rounded-full",
                              u.status === "active"
                                ? "bg-[var(--success)]"
                                : u.status === "pending"
                                  ? "bg-[var(--warning)]"
                                  : u.status === "suspended" || u.status === "rejected"
                                    ? "bg-destructive"
                                    : "bg-muted-foreground"
                            )}
                          />
                          <span className="text-xs text-muted-foreground">
                            {STATUS_LABEL[u.status] ?? u.status}
                          </span>
                        </span>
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
                            className="inline-flex items-center gap-0.5 rounded-full bg-[var(--warning-bg)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--warning)] tabular-nums transition-opacity hover:opacity-90 cursor-pointer"
                            title="Xem lịch sử cảnh cáo"
                          >
                            <IconAlertTriangle size={10} aria-hidden />
                            {warningsCount}
                          </button>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                      {formatDateShort(u.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      {u.status === "pending" ? (
                        <div className="flex items-center justify-end gap-1">
                          {ENABLE_PREMIUM_TIERS ? (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 text-[11px] font-semibold text-[var(--success)] border-[var(--brand-green-border)] hover:bg-[var(--success-bg)]"
                                disabled={isApprovePending}
                                onClick={() => onQuickApprove(u, "free")}
                              >
                                Free
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                className="h-7 px-2 text-[11px] font-semibold gap-1"
                                disabled={isApprovePending}
                                onClick={() => onQuickApprove(u, "premium")}
                              >
                                <IconCrown size={11} aria-hidden /> Pro
                              </Button>
                            </>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-7 px-2.5 text-[11px] font-semibold text-[var(--success)] border-[var(--brand-green-border)] hover:bg-[var(--success-bg)]"
                              disabled={isApprovePending}
                              onClick={() => onQuickApprove(u, "free")}
                            >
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
                            onClick={() =>
                              onOpenReject({
                                id: u.id,
                                fullName: u.fullName,
                                email: u.email,
                              })
                            }
                          >
                            <IconX size={14} aria-hidden />
                          </Button>
                        </div>
                      ) : (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Thao tác với ${u.fullName}`}
                            >
                              <IconDots size={16} aria-hidden />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-52">
                            {u.role === "student" && (
                              <>
                                <DropdownMenuItem asChild>
                                  <Link href={`/admin/students/${u.id}/progress`}>
                                    <IconChartBar size={15} /> Xem tiến độ
                                  </Link>
                                </DropdownMenuItem>
                                {ENABLE_PREMIUM_TIERS && (
                                  <DropdownMenuItem
                                    onClick={() => onToggleTier(u)}
                                    disabled={isTierPending}
                                  >
                                    <IconCrown size={15} />
                                    {tier === "premium"
                                      ? "Chuyển về gói Free"
                                      : "Nâng cấp Premium"}
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem
                                  onClick={() =>
                                    onOpenWarnings({
                                      id: u.id,
                                      fullName: u.fullName,
                                      email: u.email,
                                    })
                                  }
                                >
                                  <IconAlertTriangle size={15} />
                                  Cảnh cáo ({warningsCount})
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                              </>
                            )}
                            <DropdownMenuItem onClick={() => onOpenResetPassword(u)}>
                              <IconKey size={15} /> Đặt lại mật khẩu
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => onOpenRevokeSessions(u)}>
                              <IconLogout size={15} /> Đăng xuất mọi thiết bị
                            </DropdownMenuItem>
                            {u.status === "active" ? (
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() => onOpenSuspend(u)}
                              >
                                <IconLock size={15} /> Khoá tài khoản
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem
                                disabled={isStatusPending}
                                onClick={() => onActivate(u)}
                              >
                                <IconUserCog size={15} /> Kích hoạt lại
                              </DropdownMenuItem>
                            )}
                            {u.role !== "admin" && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  variant="destructive"
                                  onClick={() =>
                                    onOpenDelete({
                                      id: u.id,
                                      fullName: u.fullName,
                                      email: u.email,
                                      role: u.role,
                                    })
                                  }
                                >
                                  <IconTrash size={15} /> Xoá tài khoản
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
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
    </>
  )
}
