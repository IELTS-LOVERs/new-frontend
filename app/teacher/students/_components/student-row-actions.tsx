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
  IconTrash,
  IconX,
} from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { LifecycleTargetUser } from "@/components/shared/user-lifecycle-dialogs"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import type { AccountTier, UserStatus } from "@/lib/api/types"
import type { RegisteredStudent } from "@/lib/api/users"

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
}: StudentRowActionsProps) {
  if (student.status === "pending") {
    return (
      <div className="flex items-center justify-end gap-1">
        {ENABLE_PREMIUM_TIERS ? (
          <>
            <Button
              size="sm"
              variant="outline"
              className="h-7 px-2 text-[11px] font-semibold text-[var(--success)] border-[var(--brand-green-border)] hover:bg-[var(--success-bg)]"
              disabled={isApproving}
              onClick={() => onQuickApprove(student.id, student.fullName, "free")}
            >
              Duyệt Free
            </Button>
            <Button
              size="sm"
              className="h-7 px-2 text-[11px] font-semibold gap-1"
              disabled={isApproving}
              onClick={() => onQuickApprove(student.id, student.fullName, "premium")}
            >
              <IconCrown size={11} />
              Pro
            </Button>
          </>
        ) : (
          <Button
            size="sm"
            variant="outline"
            className="h-7 px-2.5 text-[11px] font-semibold text-[var(--success)] border-[var(--brand-green-border)] hover:bg-[var(--success-bg)]"
            disabled={isApproving}
            onClick={() => onQuickApprove(student.id, student.fullName, "free")}
          >
            Duyệt
          </Button>
        )}
        <Button
          size="icon-sm"
          variant="ghost"
          className="size-7 text-destructive hover:bg-destructive/10"
          title="Từ chối"
          onClick={() =>
            onOpenReject({
              id: student.id,
              fullName: student.fullName,
              email: student.email,
            })
          }
        >
          <IconX size={14} />
        </Button>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-end gap-1">
      <Button asChild variant="ghost" size="sm" className="gap-1 text-xs h-7 px-2">
        <Link href={`/teacher/students/${student.id}/progress`}>
          <IconChartBar size={14} />
          Tiến độ
        </Link>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" className="size-7" aria-label={`Thao tác với ${student.fullName}`}>
            <IconDots size={15} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          {ENABLE_PREMIUM_TIERS && (
            <DropdownMenuItem
              onClick={() => onToggleTier(student.id, student.fullName, tier)}
              disabled={isUpdatingTier}
            >
              <IconCrown size={15} />
              {tier === "premium" ? "Chuyển về gói Free" : "Nâng cấp Premium"}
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
            <IconAlertTriangle size={15} />
            Cảnh cáo ({warningsCount})
          </DropdownMenuItem>
          {student.status === "rejected" ? (
            <DropdownMenuItem
              onClick={() => onQuickApprove(student.id, student.fullName, tier)}
            >
              <IconCheck size={15} /> Duyệt hoạt động lại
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
                  <IconLock size={15} /> Khoá tài khoản
                </>
              ) : (
                <>
                  <IconLockOpen size={15} /> Mở khoá tài khoản
                </>
              )}
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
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
            <IconTrash size={15} /> Xoá tài khoản
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
