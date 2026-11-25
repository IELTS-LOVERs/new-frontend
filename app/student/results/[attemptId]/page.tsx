"use client"

import { DetailSkeleton } from "@/components/shared/query-states"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { parseAsString, useQueryState } from "nuqs"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import {
  IconAward,
  IconChartBar,
  IconChevronLeft,
  IconCircleCheck,
  IconCircleX,
  IconClock,
  IconEye,
  IconLock,
  IconRotateClockwise,
} from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import { ApiError } from "@/lib/api/client"
import { formatBand, QUESTION_GROUP_TYPE_LABEL } from "@/lib/format"
import {
  useAttemptResultQuery,
  useAttemptReviewQuery,
  useMyAttemptsQuery,
} from "@/hooks/use-attempts"
import { useExamDetailQuery } from "@/hooks/use-exams"
import { PostSubmissionResources } from "@/features/practice/components/post-submission-resources"
import { AttemptReviewView } from "@/features/exam-engine/components/attempt-review-view"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import type {
  AttemptResult,
  AttemptResultDetail,
  CandidateExam,
  SkillType,
} from "@/lib/api/types"

const TABS: Array<{ id: SkillType; label: string }> = [
  { id: "listening", label: "Listening" },
  { id: "reading", label: "Reading" },
  { id: "writing", label: "Writing" },
]

const FILTERS = [
  { value: "all", label: "Tất cả" },
  { value: "wrong", label: "Sai" },
  { value: "correct", label: "Đúng" },
  { value: "blank", label: "Bỏ trống" },
] as const

type FilterValue = (typeof FILTERS)[number]["value"]

export default function StudentResultDetailPage() {
  const params = useParams<{ attemptId: string }>()
  const attemptId = params.attemptId

  return <RealResultDetail attemptId={attemptId} />
}

// ─── REAL ────────────────────────────────────────────────────────────────────
function RealResultDetail({ attemptId }: { attemptId: string }) {
  const resultQuery = useAttemptResultQuery(attemptId)
  // Chỉ gọi danh sách tra cứu khi result đã tải xong nhưng thiếu examId
  const needsExamIdFallback = Boolean(resultQuery.data && !resultQuery.data.examId)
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

function ResultDetailView({ attemptId, result, exam, isLoading, error, refetch }: ResultDetailViewProps) {
  const [viewMode, setViewMode] = useQueryState("view", parseAsString.withDefault("review"))
  const [tab, setTab] = useQueryState("tab", parseAsString.withDefault("listening"))
  const [filter, setFilter] = useQueryState("filter", parseAsString.withDefault("all"))
  const reviewQuery = useAttemptReviewQuery(attemptId, Boolean(result) && viewMode === "review")

  if (isLoading) {
    return <DetailSkeleton variant="result" />
  }

  if (error || !result) {
    const message =
      error instanceof ApiError ? error.message : "Không tải được kết quả bài thi."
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
            <Button variant="default" size="sm" onClick={refetch} className="font-semibold">
              Thử lại
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // CHG-04 fallback: scores = {} khi showScoreAfterSubmit=false → vẫn show review đáp án
  const hasScores = Object.keys(result.scores ?? {}).length > 0
  const isWritingGraded = Boolean(result.writingReview)

  // G11: biết đề có Writing section qua exam.sections (đã lược đáp án)
  const hasWritingSection = !!exam?.sections?.some((s) => s.skill === "writing")
  const examTitle = exam?.title ?? result.examTitle ?? "Bài thi"
  const durationMinutes = exam?.durationMinutes ?? result.examDurationMinutes
  const isExpired = result.status === "expired"

  const isPractice =
    result.examKind === "practice" || exam?.kind === "practice"
  const backHref = isPractice ? "/student/practice" : "/student/exams"
  const backLabel = isPractice ? "Quay lại luyện tập" : "Quay lại đề thi"

  const canRetake = Boolean(result.canRetake)
  const retakeHref = result.assignmentId
    ? `/exam/start/${result.assignmentId}`
    : result.examId
      ? `/exam/start/practice/${result.examId}`
      : backHref
  const retakeCountLabel =
    typeof result.maxAttempts === "number" && result.maxAttempts > 0
      ? ` (${result.attemptsUsed ?? 1}/${result.maxAttempts})`
      : ""

  // Map detail by questionId for quick lookup
  const detailByQuestionId = new Map<string, AttemptResultDetail>()
  result.details.forEach((d) => detailByQuestionId.set(d.questionId, d))

  // Build per-skill question lists from exam.sections + match với result.details
  type Row = {
    questionId: string
    order: number
    prompt: string
    groupType?: string
    groupInstructions?: string
    detail?: AttemptResultDetail
  }

  const rowsBySkill: Record<SkillType, Row[]> = { listening: [], reading: [], writing: [] }
  if (exam) {
    // Numbering is canonical per skill (see backend normalizeExamSectionNumbering),
    // so a mixed practice (e.g. Reading + Writing) keeps 1..N inside each skill.
    const skillOrder: Record<SkillType, number> = { listening: 0, reading: 0, writing: 0 }
    exam.sections.forEach((sec) => {
      const skill = sec.skill as SkillType

      ;(sec.questionGroups ?? []).forEach((g) => {
        g.questions.forEach((q) => {
          skillOrder[skill] = (skillOrder[skill] ?? 0) + 1
          rowsBySkill[skill]?.push({
            questionId: q.id,
            order: q.questionNumber ?? skillOrder[skill],
            // The snapshot holds the prompt the candidate actually saw; fall back
            // to the live exam only for legacy attempts without a snapshot.
            prompt: detailByQuestionId.get(q.id)?.prompt || q.prompt,
            groupType: g.groupType,
            groupInstructions: g.instructions,
            detail: detailByQuestionId.get(q.id),
          })
        })
      })
    })
  }

  // Fallback: nếu exam không có (chưa tải được) → dựng rows trực tiếp từ details
  if (!exam && result.details.length > 0) {
    result.details.forEach((d, idx) => {
      const isWriting =
        d.skill === "writing" || d.groupType?.startsWith("writing_")
      const targetSkill: SkillType = isWriting
        ? "writing"
        : d.skill === "reading"
          ? "reading"
          : "listening"
      rowsBySkill[targetSkill].push({
        questionId: d.questionId,
        order: d.questionNumber ?? idx + 1,
        prompt: d.prompt || d.questionId,
        groupType: d.groupType,
        detail: d,
      })
    })
  }

  const applyFilter = (rows: Row[]): Row[] => {
    if (filter === "all") return rows
    return rows.filter((r) => {
      const d = r.detail
      if (!d) return filter === "blank"
      if (filter === "correct") return d.isCorrect
      if (filter === "wrong") return !d.isCorrect && !!d.studentAnswer
      // blank
      return !d.studentAnswer
    })
  }

  const countFor = (rows: Row[], f: FilterValue) => {
    if (f === "all") return rows.length
    return rows.filter((r) => {
      const d = r.detail
      if (!d) return f === "blank"
      if (f === "correct") return d.isCorrect
      if (f === "wrong") return !d.isCorrect && !!d.studentAnswer
      return !d.studentAnswer
    }).length
  }

  const isRawDisplay = isPractice || result.scoreMode === "raw"
  const rawTotal = result.totalPoints ?? result.questionCount ?? 0
  const fallbackCorrect = result.details.filter(
    (d) => !d.groupType?.startsWith("writing") && d.isCorrect
  ).length
  const fallbackBlank = result.details.filter(
    (d) =>
      !d.groupType?.startsWith("writing") &&
      (!d.studentAnswer || d.studentAnswer.trim() === "")
  ).length
  const fallbackWrong = result.details.filter(
    (d) =>
      !d.groupType?.startsWith("writing") &&
      !!d.studentAnswer &&
      d.studentAnswer.trim() !== "" &&
      !d.isCorrect
  ).length
  const correctCount = result.correctCount ?? fallbackCorrect
  const wrongCount = result.wrongCount ?? fallbackWrong
  const blankCount = result.blankCount ?? fallbackBlank
  const countTotal = correctCount + wrongCount + blankCount

  // Writing-only practice has no auto-gradable questions, so the correct/wrong
  // cards would read "0/0" (or "0/1" — practice attempts persist a
  // questionCount that still includes writing). Those results show the
  // teacher-graded status instead.
  const objectiveDetails = result.details.filter(
    (d) => !(d.skill === "writing" || d.groupType?.startsWith("writing"))
  )
  const isObjectiveEmpty = isRawDisplay && objectiveDetails.length === 0

  const availableSkills = (["listening", "reading", "writing"] as const).filter(
    (k) => rowsBySkill[k].length > 0
  )
  const currentTab: SkillType = availableSkills.includes(tab as SkillType)
    ? (tab as SkillType)
    : (availableSkills[0] ?? "listening")

  const currentRows = rowsBySkill[currentTab]
  const filteredRows = applyFilter(currentRows)

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-12">
      {/* Back button */}
      <div>
        <Button variant="ghost" size="sm" asChild className="gap-2 text-xs">
          <Link href={backHref}>
            <IconChevronLeft size={15} />
            <span>{backLabel}</span>
          </Link>
        </Button>
      </div>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="text-xs font-medium">
              {isExpired ? "Hết giờ" : "Đã nộp"}
            </Badge>
            {isPractice && (
              <Badge
                variant="outline"
                className="text-xs border-primary/30 text-primary bg-primary/5"
              >
                Bài luyện tập
              </Badge>
            )}
            {isExpired && (
              <Badge variant="outline" className="text-xs">
                Tự động nộp khi hết giờ
              </Badge>
            )}
            {!hasScores && !isPractice && (
              <Badge variant="outline" className="text-xs">
                Giáo viên chưa công bố điểm cho bài này
              </Badge>
            )}
          </div>
          <h1 className="font-heading text-xl md:text-2xl font-semibold tracking-tight text-foreground">
            {isPractice ? "Kết quả luyện tập" : "Kết quả thi"}: {examTitle}
          </h1>
          <p className="text-xs text-muted-foreground">
            {isPractice
              ? "Bài luyện tập hiển thị kết quả và hướng dẫn giải chi tiết bên dưới."
              : "Listening & Reading được chấm tự động ngay sau khi nộp bài."}
          </p>
        </div>

        {/* Action buttons: retake (G5), progress, back */}
        <div className="flex flex-wrap items-center gap-2.5">
          {canRetake && (
            <Button size="sm" asChild className="gap-1.5 font-medium text-xs">
              <Link href={retakeHref}>
                <IconRotateClockwise size={14} />
                <span>Làm lại bài thi{retakeCountLabel}</span>
              </Link>
            </Button>
          )}

          <Button variant="outline" size="sm" asChild className="gap-1.5 text-xs">
            <Link href="/student/progress">
              <IconChartBar size={14} />
              <span>Xem tiến độ</span>
            </Link>
          </Button>

          <Button variant="ghost" size="sm" asChild className="text-xs">
            <Link href={backHref}>{backLabel}</Link>
          </Button>
        </div>
      </div>

      {/* Score Cards */}
      {isObjectiveEmpty ? (
        <Card className="border-border bg-card">
          <CardContent className="flex items-start gap-3 p-5 text-sm">
            <IconClock size={16} className="mt-0.5 shrink-0 text-amber-600" />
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
      ) : isRawDisplay ? (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
          <Card className="border-border bg-card">
            <CardHeader className="p-4 pb-1">
              <CardDescription className="text-xs font-medium">SỐ CÂU ĐÚNG</CardDescription>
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
              <CardDescription className="text-xs font-medium">SỐ CÂU SAI</CardDescription>
              <CardTitle className="font-mono text-3xl font-semibold text-rose-600 dark:text-rose-400">
                {wrongCount}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-1 text-[11px] text-muted-foreground">
              Đã trả lời nhưng chưa đúng
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader className="p-4 pb-1">
              <CardDescription className="text-xs font-medium">BỎ TRỐNG</CardDescription>
              <CardTitle className="font-mono text-3xl font-semibold text-amber-600 dark:text-amber-400">
                {blankCount}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-1 text-[11px] text-muted-foreground">
              Không có câu trả lời
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader className="p-4 pb-1">
              <CardDescription className="text-xs font-medium">TỶ LỆ ĐÚNG</CardDescription>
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
              <CardDescription className="text-xs font-medium">THỜI GIAN LÀM</CardDescription>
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
      ) : hasScores ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {/* Overall */}
          <Card className="border-border bg-card">
            <CardHeader className="p-4 pb-1">
              <CardDescription className="text-xs font-medium">OVERALL BAND</CardDescription>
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

          {/* Listening */}
          <Card className="border-border bg-card">
            <CardHeader className="p-4 pb-1">
              <CardDescription className="text-xs font-medium">LISTENING</CardDescription>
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

          {/* Reading */}
          <Card className="border-border bg-card">
            <CardHeader className="p-4 pb-1">
              <CardDescription className="text-xs font-medium">READING</CardDescription>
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

          {/* Writing */}
          <Card className="border-border bg-card">
            <CardHeader className="p-4 pb-1">
              <CardDescription className="text-xs font-medium">WRITING</CardDescription>
              <CardTitle className="font-mono text-3xl font-semibold text-foreground">
                {formatBand(result.scores.writingBand)}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-1 text-[11px]">
              {isWritingGraded ? (
                <span className="text-muted-foreground">Đã chấm bởi giáo viên</span>
              ) : hasWritingSection ? (
                <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
                  <IconClock size={12} />
                  Chờ giáo viên chấm
                </span>
              ) : (
                <span className="text-muted-foreground">—</span>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card className="border-border bg-card">
          <CardContent className="p-5 text-sm text-muted-foreground">
            Giáo viên chưa công bố điểm cho bài này. Bạn vẫn có thể xem lại đáp án chi tiết bên dưới.
          </CardContent>
        </Card>
      )}

      {/* Writing teacher feedback */}
      {hasWritingSection && (
        isWritingGraded && result.writingReview ? (
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <IconAward size={18} className="text-primary" />
              <h3 className="font-heading text-sm sm:text-base font-semibold text-foreground">
                Nhận xét & Đánh giá Writing từ Giáo viên
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
              {result.writingReview.task1 && (
                <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-medium text-foreground">Task 1: Report</span>
                    <Badge variant="outline" className="font-mono font-semibold text-xs">
                      Band {formatBand(result.writingReview.task1.score)}
                    </Badge>
                  </div>
                  {result.writingReview.task1.comment && (
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {result.writingReview.task1.comment}
                    </p>
                  )}
                </div>
              )}

              {result.writingReview.task2 && (
                <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-medium text-foreground">Task 2: Essay</span>
                    <Badge variant="outline" className="font-mono font-semibold text-xs">
                      Band {formatBand(result.writingReview.task2.score)}
                    </Badge>
                  </div>
                  {result.writingReview.task2.comment && (
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {result.writingReview.task2.comment}
                    </p>
                  )}
                </div>
              )}
            </div>

            {result.writingReview.generalFeedback && (
              <div className="rounded-xl border border-border bg-muted/30 p-3.5 text-xs leading-relaxed">
                <span className="font-semibold text-foreground block mb-1">
                  Nhận xét chung của giáo viên:
                </span>
                <p className="text-muted-foreground">{result.writingReview.generalFeedback}</p>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border p-5 text-center space-y-2 bg-muted/10">
            <div className="inline-flex size-9 items-center justify-center rounded-full bg-amber-500/10 text-amber-600">
              <IconClock size={18} />
            </div>
            <h4 className="font-heading font-semibold text-sm text-foreground">
              Phần thi Writing đang trong hàng đợi chấm điểm
            </h4>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Giáo viên phụ trách lớp sẽ sớm chấm và nhận xét chi tiết Task 1 & Task 2. Điểm
              Overall chính thức sẽ được cập nhật ngay sau đó.
            </p>
          </div>
        )
      )}

      {/* Post-submission learning resources */}
      {ENABLE_PREMIUM_TIERS && result.resourcesLocked ? (
        <Card className="border-amber-500/30 bg-amber-500/5">
          <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4">
            <div className="flex items-start gap-2.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300">
                <IconLock size={16} />
              </span>
              <div className="space-y-0.5 text-xs">
                <p className="font-semibold text-foreground">
                  Video chữa bài, Tài liệu &amp; Từ vựng chỉ mở ở chế độ Luyện đề Premium
                </p>
                <p className="text-muted-foreground">
                  Bạn đang xem kết quả ở chế độ Luyện đề FREE. Liên hệ giáo viên để kích hoạt tài khoản Premium.
                </p>
              </div>
            </div>
            <Badge variant="outline" className="w-fit border-amber-500/40 text-amber-700 dark:text-amber-300 text-[11px] font-semibold">
              PRO
            </Badge>
          </CardContent>
        </Card>
      ) : result.postSubmissionResources ? (
        <PostSubmissionResources resources={result.postSubmissionResources} />
      ) : null}

      {/* Switcher: Full Exam Review vs Answer Key Table */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-muted/50 p-1 w-fit">
          <button
            type="button"
            onClick={() => setViewMode("review")}
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors",
              viewMode === "review"
                ? "bg-background text-foreground font-semibold shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <IconEye size={14} />
            Xem lại bài làm
          </button>
          <button
            type="button"
            onClick={() => setViewMode("details")}
            className={cn(
              "rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors",
              viewMode === "details"
                ? "bg-background text-foreground font-semibold shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Bảng chi tiết đáp án
          </button>
        </div>

        {viewMode === "review" ? (
          reviewQuery.isLoading ? (
            <DetailSkeleton variant="result" />
          ) : reviewQuery.isError || !reviewQuery.data ? (
            <Card className="border-border">
              <CardContent className="p-6 text-center space-y-3">
                <p className="text-xs text-muted-foreground">
                  {reviewQuery.error instanceof ApiError
                    ? reviewQuery.error.message
                    : "Không tải được nội dung coi lại bài làm."}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void reviewQuery.refetch()}
                >
                  Thử lại
                </Button>
              </CardContent>
            </Card>
          ) : (
            <AttemptReviewView
              review={reviewQuery.data}
              result={result}
              attemptId={attemptId}
            />
          )
        ) : (
      <div className="space-y-3">
        <div>
          <h3 className="font-heading text-base font-semibold text-foreground">
            Chi tiết đáp án &amp; giải thích từng câu hỏi
          </h3>
          <p className="text-xs text-muted-foreground">
            Đối chiếu câu trả lời của bạn với đáp án chuẩn
          </p>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-muted/60 p-1 w-fit">
          {TABS.map((t) => {
            const rows = rowsBySkill[t.id]
            if (t.id === "writing" && !hasWritingSection && rows.length === 0) return null
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                  currentTab === t.id
                    ? "bg-background text-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t.label} ({rows.length})
              </button>
            )
          })}
        </div>

        {/* Filter */}
        {!(availableSkills.length === 1 && availableSkills[0] === "writing") && (
          <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setFilter(f.value === "all" ? null : f.value)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                filter === f.value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:text-foreground"
              )}
            >
              {f.label}
              {f.value !== "all" && ` (${countFor(currentRows, f.value)})`}
            </button>
          ))}
        </div>
        )}

        {/* Question rows */}
        <div className="rounded-xl border border-border divide-y divide-border bg-card overflow-hidden">
          {filteredRows.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Không có câu hỏi nào ở mục này.
            </p>
          ) : (
            filteredRows.map((row) => {
              const d = row.detail
              const isBlank = !d || !d.studentAnswer
              const isCorrect = d?.isCorrect ?? false
              const isWritingRow =
                d?.skill === "writing" || !!row.groupType?.startsWith("writing_")

              return (
                <div
                  key={row.questionId}
                  className="p-4 sm:p-5 space-y-2 hover:bg-muted/20 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="font-mono font-semibold text-xs sm:text-sm text-foreground shrink-0">
                        Câu {row.order}
                      </span>
                      {row.groupType && (
                        <Badge variant="outline" className="text-[10px] font-medium border-border/80">
                          {QUESTION_GROUP_TYPE_LABEL[row.groupType as keyof typeof QUESTION_GROUP_TYPE_LABEL] ?? row.groupType}
                        </Badge>
                      )}
                      {isWritingRow ? (
                        <Badge variant="secondary" withDot className="text-[11px]">
                          Giáo viên chấm
                        </Badge>
                      ) : isBlank ? (
                        <Badge variant="secondary" withDot className="text-[11px]">
                          Bỏ trống
                        </Badge>
                      ) : isCorrect ? (
                        <Badge variant="success" withDot className="text-[11px]">
                          <IconCircleCheck size={11} className="mr-0.5" />
                          Chính xác
                        </Badge>
                      ) : (
                        <Badge variant="destructive" withDot className="text-[11px]">
                          <IconCircleX size={11} className="mr-0.5" />
                          Chưa chính xác
                        </Badge>
                      )}
                    </div>
                  </div>

                  {row.groupInstructions && (
                    <div className="text-[11px] font-medium text-muted-foreground italic">
                      <RichText text={row.groupInstructions} />
                    </div>
                  )}

                  {row.prompt && row.prompt !== row.questionId && (
                    <div className="text-xs sm:text-sm text-foreground leading-relaxed">
                      <RichText text={row.prompt} />
                    </div>
                  )}

                  {d && !isWritingRow && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-0.5">
                      <div>
                        <span className="text-muted-foreground">Đáp án của bạn: </span>
                        <span
                          className={cn(
                            "font-mono font-medium",
                            isBlank
                              ? "text-muted-foreground"
                              : isCorrect
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-destructive"
                          )}
                        >
                          {d.studentAnswer || "(Để trống)"}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Đáp án chấp nhận: </span>
                        <span className="font-mono font-medium text-emerald-600 dark:text-emerald-400">
                          {d.acceptedAnswers.length > 0 ? d.acceptedAnswers.join(" / ") : "—"}
                        </span>
                      </div>
                    </div>
                  )}

                  {d?.explanation && (
                    <div className="rounded-lg bg-muted/40 p-2.5 text-xs text-muted-foreground mt-1.5">
                      <span className="font-medium text-foreground">Giải thích: </span>
                      {d.explanation}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>
        )}
      </div>

      {/* Bottom CTA */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2 border-t border-border">
        <Button variant="default" size="sm" asChild className="gap-1.5 font-medium text-xs">
          <Link href="/student/progress">
            <IconChartBar size={14} />
            <span>Xem tiến độ của tôi</span>
          </Link>
        </Button>
        <Button variant="outline" size="sm" asChild className="text-xs">
          <Link href={backHref}>{backLabel}</Link>
        </Button>
      </div>
    </div>
  )
}

// ─── Skeleton ────────────────────────────────────────────────────────────────
