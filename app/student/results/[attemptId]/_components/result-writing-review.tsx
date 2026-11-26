"use client"

import { IconAward, IconClock } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { formatBand } from "@/lib/format"
import type { WritingReview } from "@/lib/api/types"

export interface ResultWritingReviewProps {
  hasWritingSection: boolean
  isWritingGraded: boolean
  isScoreHidden?: boolean
  writingReview: WritingReview | null | undefined
}

export function ResultWritingReview({
  hasWritingSection,
  isWritingGraded,
  isScoreHidden = false,
  writingReview,
}: ResultWritingReviewProps) {
  if (!hasWritingSection || isScoreHidden) return null

  if (isWritingGraded && writingReview) {
    return (
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <IconAward size={18} className="text-primary" />
          <h2 className="font-heading text-sm sm:text-base font-semibold text-foreground">
            Nhận xét &amp; Đánh giá Writing từ Giáo viên
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          {writingReview.task1 && (
            <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-1.5">
              <div className="flex justify-between items-center">
                <span className="text-xs font-medium text-foreground">
                  Task 1: Báo cáo
                </span>
                <Badge
                  variant="outline"
                  className="font-mono font-semibold text-xs"
                >
                  Band {formatBand(writingReview.task1.score)}
                </Badge>
              </div>
              {writingReview.task1.comment && (
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {writingReview.task1.comment}
                </p>
              )}
            </div>
          )}

          {writingReview.task2 && (
            <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-1.5">
              <div className="flex justify-between items-center">
                <span className="text-xs font-medium text-foreground">
                  Task 2: Bài luận
                </span>
                <Badge
                  variant="outline"
                  className="font-mono font-semibold text-xs"
                >
                  Band {formatBand(writingReview.task2.score)}
                </Badge>
              </div>
              {writingReview.task2.comment && (
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {writingReview.task2.comment}
                </p>
              )}
            </div>
          )}
        </div>

        {writingReview.generalFeedback && (
          <div className="rounded-xl border border-border bg-muted/30 p-3.5 text-xs leading-relaxed">
            <span className="font-semibold text-foreground block mb-1">
              Nhận xét chung của giáo viên:
            </span>
            <p className="text-muted-foreground">
              {writingReview.generalFeedback}
            </p>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-dashed border-border p-5 text-center space-y-2 bg-muted/10">
      <div className="inline-flex size-9 items-center justify-center rounded-full bg-[var(--warning-bg)] text-[var(--warning)]">
        <IconClock size={18} />
      </div>
      <h2 className="font-heading font-semibold text-sm text-foreground">
        Phần thi Writing đang trong hàng đợi chấm điểm
      </h2>
      <p className="text-xs text-muted-foreground max-w-md mx-auto">
        Giáo viên phụ trách lớp sẽ sớm chấm và nhận xét chi tiết Task 1 &amp;
        Task 2. Điểm tổng chính thức sẽ được cập nhật ngay sau đó.
      </p>
    </div>
  )
}
