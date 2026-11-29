"use client"

import { IconAward, IconClock } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { writingTagLabel } from "@/features/analytics/components/student-insights"
import type { WritingReview } from "@/lib/api/types"
import { formatBand } from "@/lib/format"

export interface ResultWritingReviewProps {
  hasWritingSection: boolean
  isWritingGraded: boolean
  isScoreHidden?: boolean
  writingReview: WritingReview | null | undefined
}

function WritingCriteria({ items }: { items: Array<[string, number]> }) {
  return (
    <dl className="grid grid-cols-4 divide-x border-y py-2">
      {items.map(([label, score]) => (
        <div key={label} className="px-2 first:pl-0">
          <dt className="text-[11px] text-muted-foreground">{label}</dt>
          <dd className="text-sm font-semibold tracking-[-0.03em] tabular-nums">{formatBand(score)}</dd>
        </div>
      ))}
    </dl>
  )
}

export function ResultWritingReview({
  hasWritingSection,
  isWritingGraded,
  isScoreHidden = false,
  writingReview,
}: ResultWritingReviewProps) {
  if (!hasWritingSection || isScoreHidden) return null

  if (isWritingGraded && writingReview) {
    const { task1, task2 } = writingReview
    return (
      <Card>
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="flex items-center gap-2">
            <IconAward size={18} className="text-primary" aria-hidden />
            <span>Nhận xét &amp; Đánh giá Writing từ Giáo viên</span>
          </CardTitle>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {writingReview.task1 && (
              <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-bg-subtle/40 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-foreground">
                    Task 1: Báo cáo
                  </span>
                  <Badge variant="outline" className="font-semibold tabular-nums">
                    Band {formatBand(writingReview.task1.score)}
                  </Badge>
                </div>
                {task1?.criteria && <WritingCriteria items={Object.entries({ TA: task1.criteria.ta, CC: task1.criteria.cc, LR: task1.criteria.lr, GRA: task1.criteria.gra })} />}
                {writingReview.task1.comment && (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {writingReview.task1.comment}
                  </p>
                )}
              </div>
            )}

            {writingReview.task2 && (
              <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-bg-subtle/40 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-foreground">
                    Task 2: Bài luận
                  </span>
                  <Badge variant="outline" className="font-semibold tabular-nums">
                    Band {formatBand(writingReview.task2.score)}
                  </Badge>
                </div>
                {task2?.criteria && <WritingCriteria items={Object.entries({ TR: task2.criteria.tr, CC: task2.criteria.cc, LR: task2.criteria.lr, GRA: task2.criteria.gra })} />}
                {writingReview.task2.comment && (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {writingReview.task2.comment}
                  </p>
                )}
              </div>
            )}
          </div>

          {Boolean(writingReview.errorTags?.length) && (
            <div className="flex flex-wrap gap-1.5">
              {writingReview.errorTags?.map((tag) => <Badge key={tag} variant="categoryOrange">{writingTagLabel(tag)}</Badge>)}
            </div>
          )}
          {writingReview.generalFeedback && (
            <div className="flex flex-col gap-1 rounded-lg border border-border bg-bg-subtle/50 p-3.5 text-xs leading-relaxed">
              <span className="font-semibold text-foreground">
                Nhận xét chung của giáo viên:
              </span>
              <p className="text-muted-foreground">
                {writingReview.generalFeedback}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border bg-bg-subtle/30 p-5 text-center">
      <div className="inline-flex size-9 items-center justify-center rounded-lg bg-[var(--pending-bg)] text-[var(--pending)]">
        <IconClock size={18} aria-hidden />
      </div>
      <h2 className="font-heading text-sm font-semibold text-foreground">
        Phần thi Writing đang trong hàng đợi chấm điểm
      </h2>
      <p className="max-w-md text-xs text-muted-foreground">
        Giáo viên phụ trách lớp sẽ sớm chấm và nhận xét chi tiết Task 1 &amp;
        Task 2. Điểm tổng chính thức sẽ được cập nhật ngay sau đó.
      </p>
    </div>
  )
}
