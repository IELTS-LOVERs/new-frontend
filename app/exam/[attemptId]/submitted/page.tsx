"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  IconArrowRight,
  IconAward,
  IconCircleCheck,
  IconClock,
  IconHome,
  IconRefresh,
} from "@tabler/icons-react"
import { BrandLogo } from "@/components/layout/brand-logo"
import { formatApiError } from "@/lib/api/error-messages"
import { formatBand, formatDate, isRawAttemptScoring, SKILL_LABEL } from "@/lib/format"
import { isAttemptScoreHidden } from "@/lib/score-format"
import { useAttemptResultQuery } from "@/hooks/use-attempts"
import { isOpenEndedSkill } from "@/features/exam-engine/lib/exam-flow"
import { exitFullscreenSafe } from "@/features/exam-engine/lib/fullscreen"
import {
  readAttemptReturnToCourse,
  sanitizeCourseReturnPath,
} from "@/lib/redirect-utils"
import type { AttemptResultDetail } from "@/lib/api/types"
import { Skeleton } from "@/components/ui/skeleton"

export default function ExamSubmittedPage() {
  const params = useParams<{ attemptId: string }>()
  const attemptId = params.attemptId

  React.useEffect(() => {
    void exitFullscreenSafe("exam-submitted")
  }, [])

  return <RealSubmitted attemptId={attemptId} />
}

function RealSubmitted({ attemptId }: { attemptId: string }) {
  const resultQuery = useAttemptResultQuery(attemptId)
  const result = resultQuery.data

  if (resultQuery.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/20 p-6">
        <div className="w-full max-w-2xl space-y-6">
          <Skeleton className="h-8 w-64 mx-auto" />
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    )
  }

  if (resultQuery.isError || !result) {
    const message = formatApiError(resultQuery.error, "Không tải được kết quả bài thi.")
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/20 p-6">
        <Card className="max-w-md">
          <CardContent className="text-center space-y-3">
            <p className="text-sm text-muted-foreground">{message}</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button
                variant="default"
                size="sm"
                onClick={() => void resultQuery.refetch()}
                className="gap-1.5"
              >
                <IconRefresh size={14} />
                <span>Thử lại</span>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/student">Về trang chủ</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const isPractice = result.examKind === "practice"
  const isScoreHidden = isAttemptScoreHidden(result)
  const isRawResult = isRawAttemptScoring({
    examKind: result.examKind,
    scoringMode: result.scoreMode,
  })
  const rawTotal = result.totalPoints ?? result.questionCount ?? 0
  const isWritingDetail = (d: AttemptResultDetail) =>
    d.skill === "writing" || Boolean(d.groupType?.startsWith("writing"))
  const isSpeakingDetail = (d: AttemptResultDetail) =>
    d.skill === "speaking" || Boolean(d.groupType?.startsWith("speaking"))
  const isOpenEndedDetail = (d: AttemptResultDetail) =>
    isOpenEndedSkill(d.skill) || isWritingDetail(d) || isSpeakingDetail(d)
  const writingDetails = result.details.filter(isWritingDetail)
  const speakingDetails = result.details.filter(isSpeakingDetail)
  const openEndedDetails = result.details.filter(isOpenEndedDetail)
  const objectiveCount = result.details.length - openEndedDetails.length
  // Bài luyện tập chỉ có Writing/Speaking (không có câu khách quan) → 0/0 vô nghĩa.
  const openEndedOnly = openEndedDetails.length > 0 && objectiveCount === 0
  const writingOnly = writingDetails.length > 0 && speakingDetails.length === 0 && objectiveCount === 0
  const speakingOnly = speakingDetails.length > 0 && writingDetails.length === 0 && objectiveCount === 0
  const fallbackCorrect = isScoreHidden
    ? 0
    : result.details.filter((d) => !isOpenEndedDetail(d) && d.isCorrect).length
  const fallbackBlank = isScoreHidden
    ? 0
    : result.details.filter(
        (d) => !isOpenEndedDetail(d) && (!d.studentAnswer || d.studentAnswer.trim() === "")
      ).length
  const fallbackWrong = isScoreHidden
    ? 0
    : result.details.filter(
        (d) =>
          !isOpenEndedDetail(d) &&
          !!d.studentAnswer &&
          d.studentAnswer.trim() !== "" &&
          !d.isCorrect
      ).length
  const correctCount = isScoreHidden ? 0 : (result.correctCount ?? fallbackCorrect)
  const wrongCount = isScoreHidden ? 0 : (result.wrongCount ?? fallbackWrong)
  const blankCount = isScoreHidden ? 0 : (result.blankCount ?? fallbackBlank)
  const countTotal = isScoreHidden ? 0 : correctCount + wrongCount + blankCount
  const homeHref = isPractice ? "/student/practice" : "/student/exams"
  const homeLabel = isPractice ? "Về mục luyện tập" : "Về danh sách đề thi"

  const writingGraded = !!result.writingReview
  const hasWriting = writingDetails.length > 0 || result.writingReview != null
  const isWritingPending = hasWriting && !writingGraded
  const speakingBandValue =
    result.scores?.speakingBand ?? result.speakingEvaluation?.overallBand ?? null
  const speakingGraded = !!result.speakingEvaluation || result.scores?.speakingBand != null
  const hasSpeaking =
    speakingDetails.length > 0 ||
    result.speakingEvaluation != null ||
    result.scores?.speakingBand != null
  const isSpeakingPending = hasSpeaking && !speakingGraded
  const hasPendingOpenEnded = isWritingPending || isSpeakingPending
  const submittedAt = formatDate(result.submittedAt ?? null)
  const examTitle = result.examTitle ?? "Bài thi"
  const pacing = isScoreHidden ? undefined : result.pacingDiagnosis
  const nextGaps = isScoreHidden ? [] : (result.nextHalfBandGaps ?? [])
  const sections = isScoreHidden ? [] : (result.sectionBreakdown ?? [])

  const bands = [
    { label: "Listening", value: result.scores?.listeningBand, pendingLabel: null as string | null },
    { label: "Reading", value: result.scores?.readingBand, pendingLabel: null as string | null },
    {
      label: "Writing",
      value: writingGraded ? result.scores?.writingBand : null,
      pendingLabel: isWritingPending ? "Chờ chấm Writing" : null,
    },
    ...(hasSpeaking
      ? [
          {
            label: "Speaking",
            value: speakingGraded ? speakingBandValue : null,
            pendingLabel: isSpeakingPending ? "Chờ chấm Speaking" : null,
          },
        ]
      : []),
    {
      label: "Tổng điểm",
      value: hasPendingOpenEnded ? null : result.scores?.overallBand,
      pendingLabel: isWritingPending
        ? "Chờ chấm Writing"
        : isSpeakingPending
          ? "Chờ chấm Speaking"
          : null,
    },
  ]

  const postLessonSteps = !isScoreHidden ? (result.postLessonSteps ?? []) : []
  const firstPostStep = postLessonSteps[0] ?? null
  const queryReturnToCourse =
    typeof window !== "undefined"
      ? sanitizeCourseReturnPath(
          new URLSearchParams(window.location.search).get("returnToCourse")
        )
      : null
  const returnToCourse = queryReturnToCourse ?? readAttemptReturnToCourse(attemptId)

  return (
    <div className="flex min-h-screen flex-col bg-muted/20">
      <header className="flex h-14 items-center justify-between border-b border-border bg-background px-6">
        <BrandLogo href="/student" compact />
        <Button variant="ghost" size="sm" asChild className="text-xs">
          <Link href={homeHref}>
            <IconHome size={15} /> {homeLabel}
          </Link>
        </Button>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-6 px-4 py-10">
        <div className="flex size-16 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <IconCircleCheck size={36} />
        </div>

        <div className="space-y-2 text-center">
          <h1 className="font-heading text-2xl font-extrabold text-foreground">
            {isPractice ? "Bạn đã hoàn thành bài luyện tập!" : "Bạn đã nộp bài thành công!"}
          </h1>
          <p className="text-sm text-muted-foreground">
            Bài thi <span className="font-semibold text-foreground">{examTitle}</span> đã được nộp
            {submittedAt !== "—" && (
              <>
                {" "}lúc <span className="tabular-nums">{submittedAt}</span>
              </>
            )}
            .
          </p>
          {result.status === "expired" && (
            <Badge variant="secondary" className="text-xs">
              Tự động nộp khi hết giờ
            </Badge>
          )}
        </div>

        <Card className="w-full border-border">
          <CardContent className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {isScoreHidden
                ? "Thông báo kết quả"
                : isPractice
                  ? "Kết quả luyện tập"
                  : "Điểm nhanh"}
            </p>
            {isScoreHidden ? (
              <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
                Giáo viên đã ẩn điểm số và đáp án sau khi nộp bài. Bạn vẫn có thể
                xem lại đề thi và câu trả lời đã chọn ở trang kết quả.
              </div>
            ) : isRawResult && openEndedOnly ? (
              <div className="flex flex-col items-center gap-1 rounded-lg border border-border bg-card py-6">
                <span className="text-[11px] font-medium text-muted-foreground">
                  {speakingOnly ? "Số câu Speaking" : writingOnly ? "Số bài viết" : "Số câu tự luận"}
                </span>
                <span className="text-xl font-semibold tracking-[-0.03em] tabular-nums text-primary">
                  {openEndedDetails.length}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {speakingOnly && speakingGraded && speakingBandValue != null
                    ? `Band ${formatBand(speakingBandValue)}`
                    : speakingOnly
                      ? "Đã ghi nhận bản thu âm"
                      : "Giáo viên chấm"}
                </span>
              </div>
            ) : isRawResult ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="flex flex-col items-center gap-1 rounded-lg border border-border bg-card py-3">
                  <span className="text-[11px] text-muted-foreground">Số câu đúng</span>
                  <span className="text-xl font-semibold tracking-[-0.03em] tabular-nums text-primary">
                    {correctCount}
                    <span className="text-sm font-normal text-muted-foreground">
                      /{countTotal || rawTotal || 0}
                    </span>
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1 rounded-lg border border-border bg-card py-3">
                  <span className="text-[11px] text-muted-foreground">Số câu sai</span>
                  <span className="text-xl font-semibold tracking-[-0.03em] tabular-nums text-destructive">
                    {wrongCount}
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1 rounded-lg border border-border bg-card py-3">
                  <span className="text-[11px] text-muted-foreground">Bỏ trống</span>
                  <span className="text-xl font-semibold tracking-[-0.03em] tabular-nums text-status-warning-foreground">
                    {blankCount}
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1 rounded-lg border border-border bg-card py-3">
                  <span className="text-[11px] text-muted-foreground">Tỷ lệ đúng</span>
                  <span className="text-xl font-semibold tracking-[-0.03em] tabular-nums text-foreground">
                    {countTotal > 0
                      ? `${Math.round((correctCount / countTotal) * 100)}%`
                      : result.percentage !== undefined
                        ? `${result.percentage}%`
                        : "—"}
                  </span>
                </div>
              </div>
            ) : (
              <div className={hasSpeaking ? "grid grid-cols-2 gap-3 sm:grid-cols-5" : "grid grid-cols-2 gap-3 sm:grid-cols-4"}>
                {bands.map((b) => (
                  <div
                    key={b.label}
                    className="flex flex-col items-center gap-1 rounded-lg border border-border bg-card py-3"
                  >
                    <span className="text-[11px] text-muted-foreground">{b.label}</span>
                    <span className="text-xl font-semibold tracking-[-0.03em] tabular-nums text-foreground">
                      {formatBand(b.value)}
                    </span>
                    {b.pendingLabel && (
                      <span className="text-[10px] font-medium text-[var(--warning)]">
                        {b.pendingLabel}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            {!isScoreHidden && hasWriting && !writingGraded && (
              <div className="flex items-start gap-2.5 rounded-lg border border-[var(--warning)]/30 bg-[var(--warning-bg)] p-3.5">
                <IconClock size={16} className="mt-0.5 text-[var(--warning)]" />
                <p className="text-xs text-foreground/90">
                  Writing sẽ được giáo viên chấm. Bạn sẽ thấy kết quả và nhận xét chi tiết tại trang{" "}
                  <span className="font-semibold">Kết quả</span> khi hoàn tất.
                </p>
              </div>
            )}
            {!isScoreHidden && hasWriting && writingGraded && (
              <div className="flex items-start gap-2.5 rounded-lg border border-primary/20 bg-primary/5 p-3.5">
                <IconAward size={16} className="mt-0.5 text-primary" />
                <p className="text-xs text-foreground/90">
                  Bài Writing đã được chấm. Xem nhận xét chi tiết của giáo viên ở trang kết quả.
                </p>
              </div>
            )}
            {!isScoreHidden && hasSpeaking && !speakingGraded && (
              <div className="flex items-start gap-2.5 rounded-lg border border-[var(--warning)]/30 bg-[var(--warning-bg)] p-3.5">
                <IconClock size={16} className="mt-0.5 text-[var(--warning)]" />
                <p className="text-xs text-foreground/90">
                  {isPractice
                    ? "Bản ghi âm Speaking đã được lưu. Bạn có thể xem lại và chấm bằng AI tại trang Kết quả."
                    : "Chờ chấm Speaking. Giáo viên sẽ nghe bản ghi âm và cập nhật điểm tại trang Kết quả."}
                </p>
              </div>
            )}
            {!isScoreHidden && hasSpeaking && speakingGraded && (
              <div className="flex items-start gap-2.5 rounded-lg border border-primary/20 bg-primary/5 p-3.5">
                <IconAward size={16} className="mt-0.5 text-primary" />
                <p className="text-xs text-foreground/90">
                  Phần thi Speaking đã được chấm (Band {formatBand(speakingBandValue)}). Xem nhận xét chi tiết ở trang kết quả.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {(pacing || nextGaps.length > 0 || sections.length > 0) && (
          <section aria-label="Gợi ý sau khi nộp" className="w-full space-y-4 border-y py-4">
            {nextGaps.map((gap) => (
              <div key={gap.skill} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
                <span className="font-medium">{SKILL_LABEL[gap.skill]} · Mốc Band {formatBand(gap.nextBand)}</span>
                <span className="tabular-nums text-muted-foreground">
                  Cần thêm {gap.questionsNeeded} câu đúng{gap.isNormalizedFromNon40 ? " theo quy đổi của đề" : ""}
                </span>
              </div>
            ))}
            {pacing && (
              <div className="space-y-1 text-sm">
                <h2 className="font-medium">Nhịp làm bài</h2>
                <p className="tabular-nums text-muted-foreground">
                  {Math.floor(pacing.durationSeconds / 60)} phút {pacing.durationSeconds % 60} giây · Bỏ trống {pacing.blankRatePct}%
                </p>
                <p className="text-muted-foreground">
                  {pacing.diagnosis === "time_management"
                    ? "Chừa thời gian ở cuối bài để xử lý các câu còn trống."
                    : pacing.diagnosis === "rushing_careless"
                      ? "Dùng thời gian còn lại để đối chiếu đáp án với đề."
                      : "Giữ nhịp làm bài và xem lại các phần còn sai nhiều."}
                </p>
              </div>
            )}
            {sections.length > 0 && (
              <ul className="divide-y text-sm">
                {sections.map((section) => (
                  <li key={`${section.skill}-${section.part}`} className="flex justify-between gap-3 py-2">
                    <span className="min-w-0">{section.title}</span>
                    <span className="shrink-0 tabular-nums text-muted-foreground">{section.correct}/{section.total} câu đúng</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <div className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
          {returnToCourse && (
            <Button asChild className="gap-2 font-semibold sm:min-w-48">
              <Link href={returnToCourse}>
                <IconArrowRight size={16} aria-hidden />
                <span>Quay lại bài học</span>
              </Link>
            </Button>
          )}
          {firstPostStep && (
            <Button asChild className="gap-2 font-semibold sm:min-w-52">
              <Link href={`/exam/${attemptId}/lesson?step=${firstPostStep}`}>
                <span>Tiếp tục bài học sau khi nộp</span>
                <IconArrowRight size={16} aria-hidden />
              </Link>
            </Button>
          )}
          <Button
            asChild
            variant={firstPostStep ? "outline" : "default"}
            className="gap-2 font-semibold sm:min-w-48"
          >
            <Link href={`/student/results/${attemptId}`}>
              <IconAward size={16} />
              {isScoreHidden ? "Xem lại bài làm" : "Xem kết quả và bài làm"}
            </Link>
          </Button>
          <Button variant="outline" asChild className="gap-2 sm:min-w-40">
            <Link href={homeHref}>
              <IconHome size={16} />
              {homeLabel}
            </Link>
          </Button>
        </div>

        <Badge variant="secondary" className="text-[10px]">
          Mã lượt làm: {attemptId}
        </Badge>
      </main>
    </div>
  )
}

