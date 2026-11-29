"use client"

import Link from "next/link"
import { IconAlertTriangle, IconAward, IconCircleCheck, IconClock } from "@tabler/icons-react"
import { StatCard } from "@/components/shared/stat-card"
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
import type { AttemptResult } from "@/lib/api/types"
import { formatBand, formatDurationHuman } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { DerivedSubmissionMetrics } from "./submission-metrics"

export interface SubmissionScoreCardsProps {
  attemptId: string
  result: AttemptResult
  metrics: DerivedSubmissionMetrics
  timeHint: React.ReactNode
}

export function SubmissionScoreCards({
  attemptId,
  result,
  metrics,
  timeHint,
}: SubmissionScoreCardsProps) {
  const {
    isRawPractice,
    hasWriting,
    writingGraded,
    objectiveTotal,
    objectiveCount,
    rawScore,
    percentage,
    correct,
    wrong,
    blank,
    answeredCount,
    listeningCount,
    readingCount,
    writingCount,
    durationSeconds,
    isTooFast,
  } = metrics

  const fastCardClass = cn(
    isTooFast && "border-[var(--warning-border)] bg-[var(--warning-bg)] text-[var(--warning)]"
  )

  return (
    <div className="flex flex-col gap-5">
      {isRawPractice && objectiveTotal === 0 && hasWriting ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            label="Writing"
            value={writingGraded ? formatBand(result.scores.writingBand) : "Chờ chấm"}
            icon={IconAward}
            accent
            hint={writingGraded ? "Đã chấm điểm" : "Đang chờ giáo viên chấm"}
          />
          <StatCard
            label="Số bài viết"
            value={writingCount}
            icon={IconCircleCheck}
            hint="Luyện tập Writing"
          />
          <StatCard
            label="Thời gian làm bài"
            value={formatDurationHuman(durationSeconds)}
            icon={IconClock}
            className={fastCardClass}
            hint={timeHint}
          />
        </div>
      ) : isRawPractice ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard
            label="Điểm đạt được"
            value={`${rawScore}/${objectiveTotal}`}
            icon={IconAward}
            accent
            hint={`${correct} câu đúng`}
          />
          <StatCard
            label="Tỷ lệ chính xác"
            value={`${percentage}%`}
            icon={IconCircleCheck}
            hint={
              listeningCount > 0 && readingCount === 0
                ? "Luyện tập Listening"
                : readingCount > 0 && listeningCount === 0
                  ? "Luyện tập Reading"
                  : "Bài luyện tập"
            }
          />
          <StatCard
            label="Sai / Bỏ trống"
            value={`${wrong} / ${blank}`}
            icon={IconAlertTriangle}
            hint={`Đã trả lời ${answeredCount}/${correct + wrong + blank} câu`}
          />
          <StatCard
            label="Thời gian làm bài"
            value={formatDurationHuman(durationSeconds)}
            icon={IconClock}
            className={fastCardClass}
            hint={timeHint}
          />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard
            label="Listening"
            value={formatBand(result.scores.listeningBand)}
            icon={IconAward}
            hint={`${result.scores.listeningRaw ?? 0}/${listeningCount || 40} đúng`}
          />
          <StatCard
            label="Reading"
            value={formatBand(result.scores.readingBand)}
            icon={IconAward}
            hint={`${result.scores.readingRaw ?? 0}/${readingCount || 40} đúng`}
          />
          <StatCard
            label="Writing"
            value={hasWriting ? (writingGraded ? formatBand(result.scores.writingBand) : "—") : "—"}
            icon={IconAward}
            hint={!hasWriting ? "Không gồm Writing" : writingGraded ? "Đã chấm" : "Chờ chấm"}
          />
          <StatCard
            label="Band tổng"
            value={result.scores.overallBand != null ? formatBand(result.scores.overallBand) : "—"}
            icon={IconAward}
            accent
            hint="Điểm tổng"
          />
          <StatCard
            label="Thời gian làm bài"
            value={formatDurationHuman(durationSeconds)}
            icon={IconClock}
            className={fastCardClass}
            hint={timeHint}
          />
        </div>
      )}

      {isTooFast && (
        <div className="flex items-start gap-3 rounded-lg border border-[var(--warning-border)] bg-[var(--warning-bg)] p-4">
          <IconAlertTriangle className="mt-0.5 size-5 shrink-0 text-[var(--warning)]" aria-hidden />
          <div className="flex flex-col gap-1 text-xs sm:text-sm">
            <p className="flex flex-wrap items-center gap-2 font-bold text-foreground">
              <span>Cảnh báo: Thời gian làm bài bất thường</span>
              <Badge variant="destructive" className="px-1.5 py-0 font-mono text-[10px] font-semibold tabular-nums">
                Nộp bài trong {formatDurationHuman(durationSeconds)}
              </Badge>
            </p>
            <p className="text-xs leading-relaxed text-foreground/80">
              Học sinh hoàn thành bài thi với tốc độ cực nhanh
              {objectiveCount > 0 && (
                <>
                  {" "}
                  (trung bình ~{durationSeconds ? Math.round(durationSeconds / objectiveCount) : "< 3"} giây/câu)
                </>
              )}
              . Thầy cô nên lưu ý kiểm tra khả năng học sinh sao chép đáp án có sẵn từ nguồn ngoài hoặc điền đáp án mà không đọc kỹ bài đọc/câu hỏi.
            </p>
          </div>
        </div>
      )}

      {hasWriting && !writingGraded && (
        <Card padding="default" className="border-[var(--warning-border)] bg-[var(--warning-bg)]">
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1">
              <p className="font-heading text-sm font-semibold text-foreground">
                Bài viết Writing đang chờ chấm
              </p>
              <p className="text-xs text-muted-foreground">
                Mở giao diện chấm điểm để chấm Task 1, Task 2 và cập nhật điểm Overall cho học sinh.
              </p>
            </div>
            <Button size="sm" className="shrink-0 font-semibold" asChild>
              <Link href={`/teacher/grading/${attemptId}`}>
                <IconAward data-icon="inline-start" aria-hidden />
                <span>Chấm Writing</span>
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {hasWriting && writingGraded && result.writingReview && (
        <Card padding="default">
          <CardHeader className="border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <IconAward className="size-4 shrink-0 text-primary" aria-hidden />
              <div className="flex flex-col gap-0.5">
                <CardTitle className="font-heading text-sm font-bold">
                  Đánh giá &amp; Nhận xét Writing
                </CardTitle>
                <CardDescription className="text-xs">
                  Kết quả chấm Task 1, Task 2 và nhận xét chung
                </CardDescription>
              </div>
            </div>
            <CardAction className="flex items-center gap-2">
              <Badge variant="outline" className="font-mono text-xs font-semibold text-primary tabular-nums">
                Band {formatBand(result.writingReview.overallWritingScore)}
              </Badge>
              <Button variant="outline" size="sm" className="text-xs" asChild>
                <Link href={`/teacher/grading/${attemptId}`}>
                  <IconAward data-icon="inline-start" aria-hidden />
                  <span>Xem / Sửa chấm Writing</span>
                </Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 pt-1">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {result.writingReview.task1 && (
                <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-muted/20 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">Task 1</span>
                    <Badge variant="outline" className="font-mono text-xs font-semibold tabular-nums">
                      Band {formatBand(result.writingReview.task1.score)}
                    </Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {result.writingReview.task1.comment || "Chưa có nhận xét chi tiết."}
                  </p>
                </div>
              )}
              {result.writingReview.task2 && (
                <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-muted/20 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">Task 2</span>
                    <Badge variant="outline" className="font-mono text-xs font-semibold tabular-nums">
                      Band {formatBand(result.writingReview.task2.score)}
                    </Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {result.writingReview.task2.comment || "Chưa có nhận xét chi tiết."}
                  </p>
                </div>
              )}
            </div>
            {result.writingReview.generalFeedback && (
              <div className="flex flex-col gap-1 rounded-lg border border-border bg-muted/30 p-3.5 text-xs leading-relaxed">
                <span className="font-semibold text-foreground">Nhận xét chung</span>
                <p className="text-muted-foreground">{result.writingReview.generalFeedback}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
