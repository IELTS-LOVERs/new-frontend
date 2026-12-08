"use client"

import Link from "next/link"
import {
  IconAlertTriangle,
  IconChartBar,
  IconCheck,
  IconCrown,
  IconDots,
  IconLock,
  IconLockOpen,
  IconPencil,
  IconTrash,
  IconX,
} from "@tabler/icons-react"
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
import type { AccountTier, UserStatus } from "@/lib/api/types"
import type { RegisteredStudent } from "@/lib/api/users"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"

export interface StudentRowActionsProps {
  student: RegisteredStudent
  warningsCount: number
  tier: AccountTier
  isApproving: boolean
  isUpdatingTier: boolean
  isUpdatingStatus: boolean
  onQuickApprove: (id: string, fullName: string, tier: AccountTier) => void
  onToggleTier: (id: string, fullName: string, currentTier?: AccountTier) => void
  onToggleSuspend: (id: string, fullName: string, currentStatus: UserStatus) => void
  onOpenReject: (user: LifecycleTargetUser) => void
  onOpenWarnings: (user: LifecycleTargetUser) => void
  onOpenDelete: (user: LifecycleTargetUser) => void
  onOpenTracking?: (student: RegisteredStudent) => void
  readOnly?: boolean
}

export function StudentRowActions({
  student,
  warningsCount,
  tier,
  isApproving,
  isUpdatingTier,
  isUpdatingStatus,
  onQuickApprove,
  onToggleTier,
  onToggleSuspend,
  onOpenReject,
  onOpenWarnings,
  onOpenDelete,
  onOpenTracking,
  readOnly = false,
}: StudentRowActionsProps) {
  if (readOnly) {
    return (
      <div className="flex items-center justify-end gap-1">
        <Button asChild variant="ghost" size="sm">
          <Link href={`/teacher/students/${student.id}/progress`}>
            <IconChartBar data-icon="inline-start" aria-hidden />
            <span>Tiến độ</span>
          </Link>
        </Button>
      </div>
    )
  }
  if (student.status === "pending") {
    return (
      <div className="flex items-center justify-end gap-1">
        {ENABLE_PREMIUM_TIERS ? (
          <>
            <Button
              size="sm"
              variant="outline"
              className="border-[var(--success-border)] text-[var(--success)] hover:bg-[var(--success-bg)]"
              disabled={isApproving}
              onClick={() => onQuickApprove(student.id, student.fullName, "free")}
            >
              Duyệt Cơ bản
            </Button>
            <Button
              variant="default"
              size="sm"
              className="font-semibold"
              disabled={isApproving}
              onClick={() => onQuickApprove(student.id, student.fullName, "premium")}
            >
              <IconCrown data-icon="inline-start" aria-hidden />
              <span>Nâng cao</span>
            </Button>
          </>
        ) : (
          <Button
            size="sm"
            variant="outline"
            className="border-[var(--success-border)] font-semibold text-[var(--success)] hover:bg-[var(--success-bg)]"
            disabled={isApproving}
            onClick={() => onQuickApprove(student.id, student.fullName, "free")}
          >
            Duyệt
          </Button>
        )}
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={`Từ chối tài khoản ${student.fullName}`}
          className="text-destructive hover:bg-destructive/10"
          title="Từ chối"
          onClick={() =>
            onOpenReject({
              id: student.id,
              fullName: student.fullName,
              email: student.email,
            })
          }
        >
          <IconX aria-hidden />
        </Button>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-end gap-1">
      <Button asChild variant="ghost" size="sm">
        <Link href={`/teacher/students/${student.id}/progress`}>
          <IconChartBar data-icon="inline-start" aria-hidden />
          <span>Tiến độ</span>
        </Link>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Thao tác với ${student.fullName}`}
          >
            <IconDots aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuGroup>
            {onOpenTracking && (
              <DropdownMenuItem onClick={() => onOpenTracking(student)}>
                <IconPencil aria-hidden />
                <span>Hồ sơ & Điểm mốc</span>
              </DropdownMenuItem>
            )}
            {ENABLE_PREMIUM_TIERS && (
              <DropdownMenuItem
                onClick={() => onToggleTier(student.id, student.fullName, tier)}
                disabled={isUpdatingTier}
              >
                <IconCrown aria-hidden />
                {tier === "premium"
                  ? "Chuyển về Cơ bản"
                  : "Nâng cấp Nâng cao"}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              onClick={() =>
                onOpenWarnings({
                  id: student.id,
                  fullName: student.fullName,
                  email: student.email,
                })
              }
            >
              <IconAlertTriangle aria-hidden />
              <span className="tabular-nums">Cảnh cáo ({warningsCount})</span>
            </DropdownMenuItem>
            {student.status === "rejected" ? (
              <DropdownMenuItem
                onClick={() => onQuickApprove(student.id, student.fullName, tier)}
              >
                <IconCheck aria-hidden /> Duyệt hoạt động lại
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                onClick={() =>
                  onToggleSuspend(student.id, student.fullName, student.status)
                }
                disabled={isUpdatingStatus}
              >
                {student.status === "active" ? (
                  <>
                    <IconLock aria-hidden /> Khoá tài khoản
                  </>
                ) : (
                  <>
                    <IconLockOpen aria-hidden /> Mở khoá tài khoản
                  </>
                )}
              </DropdownMenuItem>
            )}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem
              variant="destructive"
              onClick={() =>
                onOpenDelete({
                  id: student.id,
                  fullName: student.fullName,
                  email: student.email,
                  role: "student",
                })
              }
            >
              <IconTrash aria-hidden /> Xoá tài khoản
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
