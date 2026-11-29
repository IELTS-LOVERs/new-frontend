"use client"

import { IconClock } from "@tabler/icons-react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { AttemptResult } from "@/lib/api/types"
import { formatBand } from "@/lib/format"
import type { ResultMetrics } from "./result-helpers"

export interface ResultScoreCardsProps {
  result: AttemptResult
  metrics: ResultMetrics
}

export function ResultScoreCards({ result, metrics }: ResultScoreCardsProps) {
  const {
    isScoreHidden,
    isObjectiveEmpty,
    isWritingGraded,
    isRawDisplay,
    hasScores,
    hasWritingSection,
    correctCount,
    wrongCount,
    blankCount,
    countTotal,
    rawTotal,
    durationMinutes,
  } = metrics
  const listeningQuestions = result.details.filter((detail) => detail.skill === "listening").length
  const readingQuestions = result.details.filter((detail) => detail.skill === "reading").length

  if (isScoreHidden) {
    return (
      <Card>
        <CardContent className="text-sm text-muted-foreground">
          Giáo viên đã ẩn điểm số và đáp án sau khi nộp bài. Bạn vẫn có thể xem
          lại đề thi và câu trả lời đã chọn bên dưới.
        </CardContent>
      </Card>
    )
  }

  if (isObjectiveEmpty) {
    return (
      <Card>
        <CardContent className="flex items-start gap-3 text-sm">
          <IconClock size={16} className="mt-0.5 shrink-0 text-[var(--pending)]" />
          <div className="flex flex-col gap-1">
            <p className="font-medium text-foreground">
              {isWritingGraded
                ? "Bài Writing đã được giáo viên chấm"
                : "Bài Writing đang chờ giáo viên chấm"}
            </p>
            <p className="text-xs text-muted-foreground">
              {isWritingGraded
                ? "Xem nhận xét và điểm chi tiết bên dưới."
                : "Bài viết không chấm tự động. Giáo viên sẽ nhận xét và cho điểm sau khi xem bài của bạn."}
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (isRawDisplay) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-5">
        <Card padding="compact">
          <CardHeader className="mb-1">
            <CardDescription className="text-[11px] font-medium tracking-wide">
              SỐ CÂU ĐÚNG
            </CardDescription>
            <CardTitle className="text-2xl font-semibold tracking-[-0.03em] text-primary tabular-nums sm:text-3xl">
              {correctCount}
              <span className="text-base font-normal text-muted-foreground">
                /{countTotal || rawTotal || 0}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground tabular-nums">
            {countTotal > 0
              ? `${Math.round((correctCount / countTotal) * 100)}% số câu`
              : "Chưa có dữ liệu"}
          </CardContent>
        </Card>

        <Card padding="compact">
          <CardHeader className="mb-1">
            <CardDescription className="text-[11px] font-medium tracking-wide">
              SỐ CÂU SAI
            </CardDescription>
            <CardTitle className="text-2xl font-semibold text-destructive tabular-nums sm:text-3xl">
              {wrongCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Đã trả lời nhưng chưa đúng
          </CardContent>
        </Card>

        <Card padding="compact">
          <CardHeader className="mb-1">
            <CardDescription className="text-[11px] font-medium tracking-wide">
              BỎ TRỐNG
            </CardDescription>
            <CardTitle className="text-2xl font-semibold text-[var(--pending)] tabular-nums sm:text-3xl">
              {blankCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Không có câu trả lời
          </CardContent>
        </Card>

        <Card padding="compact">
          <CardHeader className="mb-1">
            <CardDescription className="text-[11px] font-medium tracking-wide">
              TỶ LỆ ĐÚNG
            </CardDescription>
            <CardTitle className="text-2xl font-semibold tracking-[-0.03em] text-foreground tabular-nums sm:text-3xl">
              {countTotal > 0
                ? `${Math.round((correctCount / countTotal) * 100)}%`
                : result.percentage !== undefined
                  ? `${result.percentage}%`
                  : "—"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground tabular-nums">
            {result.rawScore !== undefined
              ? `${result.rawScore}/${rawTotal} điểm`
              : "Điểm số làm bài"}
          </CardContent>
        </Card>

        <Card padding="compact">
          <CardHeader className="mb-1">
            <CardDescription className="text-[11px] font-medium tracking-wide">
              THỜI GIAN LÀM
            </CardDescription>
            <CardTitle className="text-2xl font-semibold tracking-[-0.03em] text-foreground tabular-nums">
              {result.durationSeconds != null
                ? `${Math.floor(result.durationSeconds / 60)}p ${result.durationSeconds % 60}s`
                : "—"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground tabular-nums">
            {durationMinutes ? `Giới hạn ${durationMinutes} phút` : "Tự luyện tập"}
          </CardContent>
        </Card>
      </div>
    )
  }

  if (hasScores) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        <Card padding="compact">
          <CardHeader className="mb-1">
            <CardDescription className="text-[11px] font-medium tracking-wide">
              TỔNG ĐIỂM BAND
            </CardDescription>
            <CardTitle className="text-2xl font-semibold tracking-[-0.03em] text-primary tabular-nums sm:text-3xl">
              {formatBand(result.scores.overallBand)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {isWritingGraded || !hasWritingSection
              ? "Làm tròn theo chuẩn IELTS 0.5"
              : "Sẽ cập nhật khi Writing được chấm"}
          </CardContent>
        </Card>

        <Card padding="compact">
          <CardHeader className="mb-1">
            <CardDescription className="text-[11px] font-medium tracking-wide">
              LISTENING
            </CardDescription>
            <CardTitle className="text-2xl font-semibold tracking-[-0.03em] text-foreground tabular-nums sm:text-3xl">
              {formatBand(result.scores.listeningBand)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground tabular-nums">
            {result.scores.listeningRaw != null
              ? `${result.scores.listeningRaw}${listeningQuestions > 0 ? ` / ${listeningQuestions}` : ""} điểm thô`
              : "—"}
          </CardContent>
        </Card>

        <Card padding="compact">
          <CardHeader className="mb-1">
            <CardDescription className="text-[11px] font-medium tracking-wide">
              READING
            </CardDescription>
            <CardTitle className="text-2xl font-semibold tracking-[-0.03em] text-foreground tabular-nums sm:text-3xl">
              {formatBand(result.scores.readingBand)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground tabular-nums">
            {result.scores.readingRaw != null
              ? `${result.scores.readingRaw}${readingQuestions > 0 ? ` / ${readingQuestions}` : ""} điểm thô`
              : "—"}
          </CardContent>
        </Card>

        <Card padding="compact">
          <CardHeader className="mb-1">
            <CardDescription className="text-[11px] font-medium tracking-wide">
              WRITING
            </CardDescription>
            <CardTitle className="text-2xl font-semibold tracking-[-0.03em] text-foreground tabular-nums sm:text-3xl">
              {formatBand(result.scores.writingBand)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs">
            {isWritingGraded ? (
              <span className="text-muted-foreground">Đã chấm bởi giáo viên</span>
            ) : hasWritingSection ? (
              <span className="inline-flex items-center gap-1 font-medium text-[var(--pending)]">
                <IconClock size={12} aria-hidden />
                Chờ giáo viên chấm
              </span>
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  if (hasWritingSection) {
    return (
      <Card>
        <CardContent className="flex items-start gap-3 text-sm">
          <IconClock size={16} className="mt-0.5 shrink-0 text-[var(--pending)]" />
          <div className="flex flex-col gap-1">
            <p className="font-medium text-foreground">
              {isWritingGraded
                ? "Bài Writing đã được giáo viên chấm"
                : "Bài Writing đang chờ giáo viên chấm"}
            </p>
            <p className="text-xs text-muted-foreground">
              {isWritingGraded
                ? "Xem nhận xét và điểm chi tiết bên dưới."
                : "Giáo viên phụ trách sẽ sớm chấm và cập nhật điểm band chính thức."}
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardContent className="text-sm text-muted-foreground">
        Chưa có dữ liệu điểm số cho bài thi này.
      </CardContent>
    </Card>
  )
}
