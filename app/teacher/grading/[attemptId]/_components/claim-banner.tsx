"use client"

import {
  IconAlertTriangle,
  IconArrowBackUp,
  IconLock,
  IconShieldCheck,
} from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import type { GradingClaim } from "@/lib/api/types"
import { formatRelative } from "@/lib/format"

export interface ClaimBannerProps {
  claim: GradingClaim | null
  isAdmin: boolean
  isBusy?: boolean
  errorMessage?: string | null
  onAcquire: () => void
  onRelease: () => void
  onTakeOver: () => void
}

export function ClaimBanner({
  claim,
  isAdmin,
  isBusy = false,
  errorMessage = null,
  onAcquire,
  onRelease,
  onTakeOver,
}: ClaimBannerProps) {
  const isForeignClaim = Boolean(claim && !claim.heldByMe)

  if (isForeignClaim && claim) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--warning-border)] bg-[var(--warning-bg)]/55 px-3.5 py-2.5 text-xs"
      >
        <div className="flex min-w-0 items-start gap-2.5">
          <IconAlertTriangle
            className="mt-0.5 size-4 shrink-0 text-[var(--warning)]"
            aria-hidden
          />
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="font-semibold text-foreground">
              Đang được chấm bởi {claim.teacherName} ({formatRelative(claim.claimedAt)})
            </p>
            <p className="text-muted-foreground">
              Chế độ chỉ xem — không thể lưu điểm khi giáo viên khác đang giữ quyền chấm.
            </p>
            {errorMessage && (
              <p className="font-medium text-destructive">{errorMessage}</p>
            )}
          </div>
        </div>
        {isAdmin && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isBusy}
            onClick={onTakeOver}
            className="h-8 shrink-0 bg-surface text-xs font-semibold"
          >
            <IconShieldCheck data-icon="inline-start" aria-hidden />
            <span>Tiếp quản</span>
          </Button>
        )}
      </div>
    )
  }

  if (claim && claim.heldByMe) {
    return (
      <div
        role="status"
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--info-border)] bg-[var(--info-bg)]/60 px-3.5 py-2 text-xs"
      >
        <div className="flex min-w-0 items-center gap-2">
          <IconLock className="size-3.5 shrink-0 text-[var(--info)]" aria-hidden />
          <span className="font-medium text-foreground">Bạn đang giữ quyền chấm</span>
          {errorMessage && (
            <span className="font-medium text-destructive">· {errorMessage}</span>
          )}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isBusy}
          onClick={onRelease}
          className="h-7 shrink-0 bg-surface text-xs"
        >
          <IconArrowBackUp data-icon="inline-start" aria-hidden />
          <span>Nhường bài</span>
        </Button>
      </div>
    )
  }

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-bg-subtle px-3.5 py-2 text-xs"
    >
      <div className="flex min-w-0 items-center gap-2 text-muted-foreground">
        <IconLock className="size-3.5 shrink-0" aria-hidden />
        <span>Chưa giữ quyền chấm bài này</span>
        {errorMessage && (
          <span className="font-medium text-destructive">· {errorMessage}</span>
        )}
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={isBusy}
        onClick={onAcquire}
        className="h-7 shrink-0 bg-surface text-xs font-medium"
      >
        <span>Nhận chấm bài</span>
      </Button>
    </div>
  )
}
