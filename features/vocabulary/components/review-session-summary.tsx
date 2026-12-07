"use client"

import Link from "next/link"
import { IconCircleCheck, IconPlus, IconArrowLeft } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import type { ReviewSessionSummaryStats } from "@/features/vocabulary/hooks/use-review-session"

export interface ReviewSessionSummaryProps {
  summary: ReviewSessionSummaryStats
  newRemaining: number
  isLoadingMore?: boolean
  onLoadMoreNew: () => void
}

export function ReviewSessionSummary({
  summary,
  newRemaining,
  isLoadingMore = false,
  onLoadMoreNew,
}: ReviewSessionSummaryProps) {
  const recallPct =
    summary.reviewedActions > 0
      ? Math.round((summary.rememberedCount / summary.reviewedActions) * 100)
      : 100

  return (
    <div
      data-slot="review-session-summary"
      className="mx-auto flex w-full max-w-lg flex-col items-center gap-6 rounded-xl border border-border bg-surface p-6 text-center shadow-[var(--elevation-card)] sm:p-8"
    >
      <div className="flex size-12 items-center justify-center rounded-xl bg-status-success-muted text-status-success-foreground">
        <IconCircleCheck size={28} aria-hidden />
      </div>

      <div className="space-y-1.5">
        <h1 className="font-heading text-xl font-bold text-foreground">
          Hoàn thành phiên ôn tập
        </h1>
        <p className="text-sm text-muted-foreground">
          Lịch ôn tập SM-2 đã được cập nhật cho các thẻ vừa học.
        </p>
      </div>

      <dl className="grid w-full grid-cols-3 divide-x divide-border rounded-lg border border-border bg-bg-subtle py-3">
        <div className="px-2">
          <dt className="text-xs text-muted-foreground">Lượt chấm</dt>
          <dd className="mt-0.5 text-xl font-semibold text-foreground tabular-nums">
            {summary.reviewedActions}
          </dd>
        </div>
        <div className="px-2">
          <dt className="text-xs text-muted-foreground">Tỷ lệ nhớ</dt>
          <dd className="mt-0.5 text-xl font-semibold text-status-success-foreground tabular-nums">
            {recallPct}%
          </dd>
        </div>
        <div className="px-2">
          <dt className="text-xs text-muted-foreground">Thẻ quên</dt>
          <dd className="mt-0.5 text-xl font-semibold text-foreground tabular-nums">
            {summary.forgotCount}
          </dd>
        </div>
      </dl>

      {summary.hardestCard && (
        <div className="w-full rounded-lg border border-border bg-bg-subtle/60 px-4 py-3 text-left">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Thẻ cần chú ý nhất
          </p>
          <p className="mt-1 font-heading text-sm font-bold text-foreground">
            {summary.hardestCard.word}
          </p>
          <p className="text-xs text-text-secondary">
            {summary.hardestCard.meaningVi}
          </p>
        </div>
      )}

      <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
        {newRemaining > 0 && (
          <Button
            type="button"
            variant="default"
            disabled={isLoadingMore}
            onClick={onLoadMoreNew}
          >
            <IconPlus size={15} aria-hidden />
            <span>Ôn thêm 10 thẻ mới</span>
          </Button>
        )}
        <Button variant="outline" asChild>
          <Link href="/student/vocabulary">
            <IconArrowLeft size={15} aria-hidden />
            <span>Về Sổ từ vựng</span>
          </Link>
        </Button>
      </div>
    </div>
  )
}
