"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { parseAsString, useQueryState } from "nuqs"
import {
  IconChartBar,
  IconChevronLeft,
  IconRotateClockwise,
} from "@tabler/icons-react"
import { DetailSkeleton } from "@/components/shared/query-states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { formatApiError } from "@/lib/api/error-messages"
import {
  useAttemptResultQuery,
  useAttemptReviewQuery,
  useMyAttemptsQuery,
} from "@/hooks/use-attempts"
import { useExamDetailQuery } from "@/hooks/use-exams"
import type { AttemptResult, CandidateExam, SkillType } from "@/lib/api/types"
import {
  buildRowsBySkill,
  computeResultMetrics,
} from "./_components/result-helpers"
import { ResultScoreCards } from "./_components/result-score-cards"
import { ResultWritingReview } from "./_components/result-writing-review"
import { ResultResourcesSection } from "./_components/result-resources-section"
import { ResultAnswerExplorer } from "./_components/result-answer-explorer"

export default function StudentResultDetailPage() {
  const params = useParams<{ attemptId: string }>()
  const attemptId = params.attemptId

  return <RealResultDetail attemptId={attemptId} />
}

// ─── REAL ────────────────────────────────────────────────────────────────────
function RealResultDetail({ attemptId }: { attemptId: string }) {
  const resultQuery = useAttemptResultQuery(attemptId)
  // Chỉ gọi danh sách tra cứu khi result đã tải xong nhưng thiếu examId
  const needsExamIdFallback = Boolean(
    resultQuery.data && !resultQuery.data.examId
  )
  const myAttemptsQuery = useMyAttemptsQuery({ limit: 100 }, needsExamIdFallback)
  const attemptRow = React.useMemo(
    () => myAttemptsQuery.data?.items.find((a) => a.id === attemptId),
    [myAttemptsQuery.data, attemptId]
  )
  const examId = resultQuery.data?.examId || attemptRow?.exam?.id || ""
  const examQuery = useExamDetailQuery(examId, !!examId)

  const isLoading =
    resultQuery.isLoading || (needsExamIdFallback && myAttemptsQuery.isLoading)
  // Kết quả vẫn phải xem được nếu exam detail bị chặn (đề đã đóng/assignment
  // đã archive). Chỉ coi examQuery.error / fallback error là lỗi chính khi chưa có result.
  const error =
    resultQuery.error ??
    (resultQuery.data
      ? null
      : examQuery.error ?? (needsExamIdFallback ? myAttemptsQuery.error : null))

  const refetch = () => {
    resultQuery.refetch()
    if (needsExamIdFallback) myAttemptsQuery.refetch()
    if (examId) examQuery.refetch()
  }

  return (
    <ResultDetailView
      attemptId={attemptId}
      result={resultQuery.data}
      exam={examQuery.data}
      isLoading={isLoading}
      error={error}
      refetch={refetch}
    />
  )
}

// ─── Shared View ─────────────────────────────────────────────────────────────
interface ResultDetailViewProps {
  attemptId: string
  result: AttemptResult | undefined
  exam: CandidateExam | undefined
  isLoading: boolean
  error: unknown
  refetch: () => void
}

function ResultDetailView({
  attemptId,
  result,
  exam,
  isLoading,
  error,
  refetch,
}: ResultDetailViewProps) {
  const [viewMode, setViewMode] = useQueryState(
    "view",
    parseAsString.withDefault("review")
  )
  const [tab, setTab] = useQueryState(
    "tab",
    parseAsString.withDefault("listening")
  )
  const [filter, setFilter] = useQueryState(
    "filter",
    parseAsString.withDefault("all")
  )
  const reviewQuery = useAttemptReviewQuery(
    attemptId,
    Boolean(result) && viewMode === "review"
  )

  if (isLoading) {
    return <DetailSkeleton variant="result" />
  }

  if (error || !result) {
    const message = formatApiError(error, "Không tải được kết quả bài thi.")
    return (
      <div className="mx-auto max-w-5xl space-y-6 pb-12">
        <Button variant="ghost" size="sm" asChild className="gap-2 text-xs">
          <Link href="/student/results">
            <IconChevronLeft size={15} />
            <span>Quay lại danh sách kết quả</span>
          </Link>
        </Button>
        <Card className="border-border">
          <CardContent className="p-8 text-center space-y-4">
            <p className="text-sm text-muted-foreground">{message}</p>
            <Button
              variant="default"
              size="sm"
              onClick={refetch}
              className="font-semibold"
            >
              Thử lại
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const metrics = computeResultMetrics(result, exam)
  const rowsBySkill = buildRowsBySkill(result, exam)
  const availableSkills = (["listening", "reading", "writing"] as const).filter(
    (k) => rowsBySkill[k].length > 0
  )
  const currentTab: SkillType = availableSkills.includes(tab as SkillType)
    ? (tab as SkillType)
    : (availableSkills[0] ?? "listening")

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-12">
      {/* Back button */}
      <div>
        <Button variant="ghost" size="sm" asChild className="gap-2 text-xs">
          <Link href={metrics.backHref}>
            <IconChevronLeft size={15} />
            <span>{metrics.backLabel}</span>
          </Link>
        </Button>
      </div>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="text-xs font-medium">
              {metrics.isExpired ? "Hết giờ" : "Đã nộp"}
            </Badge>
            {metrics.isPractice && (
              <Badge
                variant="outline"
                className="text-xs border-primary/30 text-primary bg-primary/5"
              >
                Bài luyện tập
              </Badge>
            )}
            {metrics.isExpired && (
              <Badge variant="outline" className="text-xs">
                Tự động nộp khi hết giờ
              </Badge>
            )}
            {metrics.isScoreHidden ? (
              <Badge variant="outline" className="text-xs">
                Giáo viên chưa công bố điểm cho bài này
              </Badge>
            ) : (
              !metrics.hasScores &&
              metrics.hasWritingSection &&
              !metrics.isWritingGraded && (
                <Badge variant="outline" className="text-xs">
                  Chờ chấm Writing
                </Badge>
              )
            )}
          </div>
          <h1 className="font-heading text-xl md:text-2xl font-semibold tracking-tight text-foreground">
            {metrics.isPractice ? "Kết quả luyện tập" : "Kết quả thi"}:{" "}
            {metrics.examTitle}
          </h1>
          <p className="text-xs text-muted-foreground">
            {metrics.isScoreHidden
              ? "Giáo viên đang ẩn điểm số và đáp án cho bài thi này."
              : metrics.isPractice
                ? "Bài luyện tập hiển thị kết quả và hướng dẫn giải chi tiết bên dưới."
                : !metrics.hasScores &&
                    metrics.hasWritingSection &&
                    !metrics.isWritingGraded
                  ? "Bài Writing sẽ được giáo viên chấm và cập nhật điểm sau khi hoàn tất."
                  : "Listening & Reading được chấm tự động ngay sau khi nộp bài."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {metrics.canRetake && (
            <Button size="sm" asChild className="gap-1.5 font-medium text-xs">
              <Link href={metrics.retakeHref}>
                <IconRotateClockwise size={14} />
                <span>Làm lại bài thi{metrics.retakeCountLabel}</span>
              </Link>
            </Button>
          )}

          <Button variant="outline" size="sm" asChild className="gap-1.5 text-xs">
            <Link href="/student/progress">
              <IconChartBar size={14} />
              <span>Xem tiến độ</span>
            </Link>
          </Button>
        </div>
      </div>

      <ResultScoreCards result={result} metrics={metrics} />

      <ResultWritingReview
        hasWritingSection={metrics.hasWritingSection}
        isWritingGraded={metrics.isWritingGraded}
        isScoreHidden={metrics.isScoreHidden}
        writingReview={result.writingReview}
      />

      <ResultResourcesSection
        resourcesLocked={result.resourcesLocked}
        resources={result.postSubmissionResources}
      />

      <ResultAnswerExplorer
        attemptId={attemptId}
        result={result}
        viewMode={viewMode}
        onChangeViewMode={(mode) => void setViewMode(mode)}
        reviewData={reviewQuery.data}
        isReviewLoading={reviewQuery.isLoading}
        isReviewError={reviewQuery.isError}
        reviewError={reviewQuery.error}
        onRefetchReview={() => void reviewQuery.refetch()}
        rowsBySkill={rowsBySkill}
        availableSkills={availableSkills}
        hasWritingSection={metrics.hasWritingSection}
        isScoreHidden={metrics.isScoreHidden}
        currentTab={currentTab}
        filter={filter}
        onSelectTab={(nextTab) => void setTab(nextTab)}
        onSelectFilter={(nextFilter) => void setFilter(nextFilter)}
      />

      {/* Bottom CTA */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2 border-t border-border">
        <Button
          variant="default"
          size="sm"
          asChild
          className="gap-1.5 font-medium text-xs"
        >
          <Link href="/student/progress">
            <IconChartBar size={14} />
            <span>Xem tiến độ của tôi</span>
          </Link>
        </Button>
        <Button variant="outline" size="sm" asChild className="text-xs">
          <Link href="/student/results">Tất cả kết quả</Link>
        </Button>
      </div>
    </div>
  )
}
