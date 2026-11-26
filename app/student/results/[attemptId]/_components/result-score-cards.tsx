"use client"

import { IconClock } from "@tabler/icons-react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { formatBand } from "@/lib/format"
import type { AttemptResult } from "@/lib/api/types"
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

  if (isScoreHidden) {
    return (
      <Card className="border-border bg-card">
        <CardContent className="p-5 text-sm text-muted-foreground">
          Giáo viên đã ẩn điểm số và đáp án sau khi nộp bài. Bạn vẫn có thể xem
          lại đề thi và câu trả lời đã chọn bên dưới.
        </CardContent>
      </Card>
    )
  }

  if (isObjectiveEmpty) {
    return (
      <Card className="border-border bg-card">
        <CardContent className="flex items-start gap-3 p-5 text-sm">
          <IconClock size={16} className="mt-0.5 shrink-0 text-[var(--warning)]" />
          <div className="space-y-1">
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
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
        <Card className="border-border bg-card">
          <CardHeader className="p-4 pb-1">
            <CardDescription className="text-xs font-medium">
              SỐ CÂU ĐÚNG
            </CardDescription>
            <CardTitle className="font-mono text-3xl font-semibold text-primary">
              {correctCount}
              <span className="text-base font-normal text-muted-foreground">
                /{countTotal || rawTotal || 0}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1 text-[11px] text-muted-foreground">
            {countTotal > 0
              ? `${Math.round((correctCount / countTotal) * 100)}% số câu`
              : "Chưa có dữ liệu"}
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="p-4 pb-1">
            <CardDescription className="text-xs font-medium">
              SỐ CÂU SAI
            </CardDescription>
            <CardTitle className="font-mono text-3xl font-semibold text-destructive">
              {wrongCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1 text-[11px] text-muted-foreground">
            Đã trả lời nhưng chưa đúng
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="p-4 pb-1">
            <CardDescription className="text-xs font-medium">
              BỎ TRỐNG
            </CardDescription>
            <CardTitle className="font-mono text-3xl font-semibold text-[var(--warning)]">
              {blankCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1 text-[11px] text-muted-foreground">
            Không có câu trả lời
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="p-4 pb-1">
            <CardDescription className="text-xs font-medium">
              TỶ LỆ ĐÚNG
            </CardDescription>
            <CardTitle className="font-mono text-3xl font-semibold text-foreground">
              {countTotal > 0
                ? `${Math.round((correctCount / countTotal) * 100)}%`
                : result.percentage !== undefined
                  ? `${result.percentage}%`
                  : "—"}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1 text-[11px] text-muted-foreground">
            {result.rawScore !== undefined
              ? `${result.rawScore}/${rawTotal} điểm`
              : "Điểm số làm bài"}
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="p-4 pb-1">
            <CardDescription className="text-xs font-medium">
              THỜI GIAN LÀM
            </CardDescription>
            <CardTitle className="font-mono text-2xl font-semibold text-foreground">
              {result.durationSeconds != null
                ? `${Math.floor(result.durationSeconds / 60)}p ${result.durationSeconds % 60}s`
                : "—"}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1 text-[11px] text-muted-foreground">
            {durationMinutes ? `Giới hạn ${durationMinutes} phút` : "Tự luyện tập"}
          </CardContent>
        </Card>
      </div>
    )
  }

  if (hasScores) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <Card className="border-border bg-card">
          <CardHeader className="p-4 pb-1">
            <CardDescription className="text-xs font-medium">
              TỔNG ĐIỂM BAND
            </CardDescription>
            <CardTitle className="font-mono text-3xl font-semibold text-primary">
              {formatBand(result.scores.overallBand)}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1 text-[11px] text-muted-foreground">
            {isWritingGraded || !hasWritingSection
              ? "Làm tròn theo chuẩn IELTS 0.5"
              : "Sẽ cập nhật khi Writing được chấm"}
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="p-4 pb-1">
            <CardDescription className="text-xs font-medium">
              LISTENING
            </CardDescription>
            <CardTitle className="font-mono text-3xl font-semibold text-foreground">
              {formatBand(result.scores.listeningBand)}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1 text-[11px] text-muted-foreground">
            {result.scores.listeningRaw != null
              ? `${result.scores.listeningRaw} / 40 câu đúng`
              : "—"}
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="p-4 pb-1">
            <CardDescription className="text-xs font-medium">
              READING
            </CardDescription>
            <CardTitle className="font-mono text-3xl font-semibold text-foreground">
              {formatBand(result.scores.readingBand)}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1 text-[11px] text-muted-foreground">
            {result.scores.readingRaw != null
              ? `${result.scores.readingRaw} / 40 câu đúng`
              : "—"}
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="p-4 pb-1">
            <CardDescription className="text-xs font-medium">
              WRITING
            </CardDescription>
            <CardTitle className="font-mono text-3xl font-semibold text-foreground">
              {formatBand(result.scores.writingBand)}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1 text-[11px]">
            {isWritingGraded ? (
              <span className="text-muted-foreground">Đã chấm bởi giáo viên</span>
            ) : hasWritingSection ? (
              <span className="inline-flex items-center gap-1 text-[var(--warning)] font-medium">
                <IconClock size={12} />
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
      <Card className="border-border bg-card">
        <CardContent className="flex items-start gap-3 p-5 text-sm">
          <IconClock size={16} className="mt-0.5 shrink-0 text-[var(--warning)]" />
          <div className="space-y-1">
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
    <Card className="border-border bg-card">
      <CardContent className="p-5 text-sm text-muted-foreground">
        Chưa có dữ liệu điểm số cho bài thi này.
      </CardContent>
    </Card>
  )
}
