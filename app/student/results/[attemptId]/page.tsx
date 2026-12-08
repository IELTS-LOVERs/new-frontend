"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { parseAsString, useQueryState } from "nuqs"
import { toast } from "sonner"
import {
  IconChartBar,
  IconChevronLeft,
  IconCircleCheck,
  IconRotateClockwise,
  IconX,
} from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { DetailSkeleton } from "@/components/shared/query-states"
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  useAttemptResultQuery,
  useAttemptReviewQuery,
  useMyAttemptsQuery,
} from "@/hooks/use-attempts"
import { useExamDetailQuery } from "@/hooks/use-exams"
import { formatApiError } from "@/lib/api/error-messages"
import {
  readAttemptReturnToCourse,
  sanitizeCourseReturnPath,
} from "@/lib/redirect-utils"
import type { AttemptResult, CandidateExam, SkillType } from "@/lib/api/types"
import { ResultAnswerExplorer } from "./_components/result-answer-explorer"
import { ResultDiagnosticsPanel } from "./_components/result-diagnostics"
import {
  buildRowsBySkill,
  computeResultMetrics,
} from "./_components/result-helpers"
import { ResultMistakeMatrix } from "./_components/result-mistake-matrix"
import { ResultResourcesSection } from "./_components/result-resources-section"
import { ResultScoreCards } from "./_components/result-score-cards"
import { ResultSpeakingReview } from "./_components/result-speaking-review"
import { ResultWritingReview } from "./_components/result-writing-review"
import { DiscussionPanel } from "@/features/discussions/components/discussion-panel"

export default function StudentResultDetailPage() {
  const params = useParams<{ attemptId: string }>()
  const attemptId = params.attemptId

  return <RealResultDetail attemptId={attemptId} />
}

function RealResultDetail({ attemptId }: { attemptId: string }) {
  const resultQuery = useAttemptResultQuery(attemptId)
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
  const error =
    resultQuery.error ??
    (resultQuery.data
      ? null
      : examQuery.error ?? (needsExamIdFallback ? myAttemptsQuery.error : null))

  const refetch = () => {
    void resultQuery.refetch()
    if (needsExamIdFallback) void myAttemptsQuery.refetch()
    if (examId) void examQuery.refetch()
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
  const [justSubmitted] = useQueryState(
    "justSubmitted",
    parseAsString.withDefault("")
  )
  const [returnToCourseParam] = useQueryState(
    "returnToCourse",
    parseAsString.withDefault("")
  )
  const returnToCourse =
    sanitizeCourseReturnPath(returnToCourseParam) ??
    readAttemptReturnToCourse(attemptId)
  const [bannerDismissed, setBannerDismissed] = React.useState(false)
  const toastedAttemptRef = React.useRef<string | null>(null)

  React.useEffect(() => {
    if (
      justSubmitted === "1" &&
      result &&
      toastedAttemptRef.current !== attemptId
    ) {
      toastedAttemptRef.current = attemptId
      toast.success("Đã nộp bài thi thành công!")
    }
  }, [justSubmitted, result, attemptId])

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
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 pb-12">
        <WorkspaceHeader
          breadcrumbs={[
            { label: "Lịch sử kết quả", href: "/student/progress?tab=history" },
            { label: "Chi tiết bài làm" },
          ]}
          title="Kết quả bài thi"
        />
        <Button variant="ghost" size="sm" asChild className="w-fit text-xs">
          <Link href="/student/progress?tab=history">
            <IconChevronLeft data-icon="inline-start" aria-hidden />
            <span>Quay lại danh sách kết quả</span>
          </Link>
        </Button>
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-6 text-center">
            <p className="text-sm text-muted-foreground">{message}</p>
            <Button variant="default" size="sm" onClick={refetch}>
              Thử lại
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const metrics = computeResultMetrics(result, exam)
  const rowsBySkill = buildRowsBySkill(result, exam)
  const availableSkills = (["listening", "reading", "writing", "speaking"] as const).filter(
    (k) => rowsBySkill[k].length > 0
  )
  const currentTab: SkillType = availableSkills.includes(tab as (typeof availableSkills)[number])
    ? (tab as SkillType)
    : (availableSkills[0] ?? "listening")

  const handleFilterWrongOrBlank = () => {
    void setViewMode("details")
    void setFilter("wrong_or_blank")
    if (availableSkills.length > 0 && !availableSkills.includes(currentTab)) {
      void setTab(availableSkills[0])
    }
    const el = document.getElementById("answer-explorer")
    el?.scrollIntoView?.({ behavior: "smooth", block: "start" })
  }

  const discussionExamId = result.examId ?? exam?.id ?? ""
  const showDiscussions =
    (result.examKind ?? exam?.kind) === "practice" &&
    exam?.purpose !== "placement" &&
    exam?.discussionEnabled !== false &&
    !metrics.isScoreHidden &&
    Boolean(discussionExamId)

  const headerActions = (
    <>
      {metrics.canRetake && (
        <Button size="sm" asChild>
          <Link href={metrics.retakeHref}>
            <IconRotateClockwise data-icon="inline-start" aria-hidden />
            <span>Làm lại bài thi{metrics.retakeCountLabel}</span>
          </Link>
        </Button>
      )}
      <Button variant="outline" size="sm" asChild>
        <Link href="/student/progress">
          <IconChartBar data-icon="inline-start" aria-hidden />
          <span>Xem tiến độ</span>
        </Link>
      </Button>
    </>
  )

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 pb-12">
      <WorkspaceHeader
        breadcrumbs={[
          { label: "Lịch sử kết quả", href: "/student/progress?tab=history" },
        ]}
        title={
          metrics.isPractice
            ? `Kết quả luyện tập: ${metrics.examTitle}`
            : `Kết quả thi: ${metrics.examTitle}`
        }
        actions={headerActions}
      />

      {justSubmitted === "1" && !bannerDismissed && (
        <Alert
          data-slot="just-submitted-banner"
          className="border-[var(--success-border)] bg-[var(--success-bg)] text-foreground"
        >
          <IconCircleCheck className="text-[var(--success)]" aria-hidden />
          <AlertTitle>Đã nộp bài thi thành công!</AlertTitle>
          <AlertDescription className="text-text-secondary">
            {metrics.isScoreHidden
              ? "Bài làm của bạn đã được ghi nhận. Giáo viên sẽ công bố điểm sau."
              : "Bài làm của bạn đã được ghi nhận và tổng hợp kết quả bên dưới."}
          </AlertDescription>
          <AlertAction>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Đóng thông báo"
              onClick={() => setBannerDismissed(true)}
            >
              <IconX aria-hidden />
            </Button>
          </AlertAction>
        </Alert>
      )}

      {/* Back link */}
      <div className="flex flex-wrap items-center gap-2">
        {returnToCourse && (
          <Button variant="default" size="sm" asChild className="text-xs font-semibold">
            <Link href={returnToCourse}>
              <IconChevronLeft data-icon="inline-start" aria-hidden />
              <span>Quay lại bài học</span>
            </Link>
          </Button>
        )}
        <Button variant="ghost" size="sm" asChild className="text-xs">
          <Link href={metrics.backHref}>
            <IconChevronLeft data-icon="inline-start" aria-hidden />
            <span>{metrics.backLabel}</span>
          </Link>
        </Button>
      </div>

      {/* Summary Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 md:flex-row md:items-center">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">
              {metrics.isExpired ? "Hết giờ" : "Đã nộp"}
            </Badge>
            {metrics.isPractice && (
              <Badge variant="default">Bài luyện tập</Badge>
            )}
            {metrics.isExpired && (
              <Badge variant="outline">Tự động nộp khi hết giờ</Badge>
            )}
            {metrics.isScoreHidden ? (
              <Badge variant="outline">
                Giáo viên chưa công bố điểm cho bài này
              </Badge>
            ) : (
              !metrics.hasScores &&
              metrics.hasWritingSection &&
              !metrics.isWritingGraded && (
                <Badge variant="pending">Chờ chấm Writing</Badge>
              )
            )}
          </div>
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
      </div>

      <ResultScoreCards result={result} metrics={metrics} />
      {!metrics.isScoreHidden && <ResultDiagnosticsPanel result={result} />}

      <ResultMistakeMatrix
        details={result.details}
        isScoreHidden={metrics.isScoreHidden}
        onFilterWrongOrBlank={handleFilterWrongOrBlank}
      />

      <ResultWritingReview
        attemptId={attemptId}
        hasWritingSection={metrics.hasWritingSection}
        isWritingGraded={metrics.isWritingGraded}
        isScoreHidden={metrics.isScoreHidden}
        revisionAvailable={result.revisionAvailable}
        writingReview={result.writingReview}
        gradingRequests={result.gradingRequests}
        details={result.details}
      />

      <ResultSpeakingReview
        attemptId={attemptId}
        examId={result.examId ?? exam?.id ?? undefined}
        examKind={result.examKind ?? exam?.kind}
        hasSpeakingSection={metrics.hasSpeakingSection}
        isScoreHidden={metrics.isScoreHidden}
        speakingEvaluation={result.speakingEvaluation}
        gradingRequests={result.gradingRequests}
      />

      <ResultResourcesSection
        isScoreHidden={metrics.isScoreHidden}
        resourcesLocked={result.resourcesLocked}
        resources={result.postSubmissionResources}
        richMedia={result.richMedia}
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

      {showDiscussions && (
        <DiscussionPanel
          examId={discussionExamId}
          questionCount={
            availableSkills.reduce((sum, s) => sum + rowsBySkill[s].length, 0) ||
            result.questionCount ||
            0
          }
        />
      )}

      {/* Bottom CTA */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 border-t border-border pt-4">
        <Button variant="default" size="sm" asChild>
          <Link href="/student/progress">
            <IconChartBar data-icon="inline-start" aria-hidden />
            <span>Xem tiến độ của tôi</span>
          </Link>
        </Button>
        <Button variant="outline" size="sm" asChild>
          <Link href="/student/progress?tab=history">Tất cả kết quả</Link>
        </Button>
      </div>
    </div>
  )
}
