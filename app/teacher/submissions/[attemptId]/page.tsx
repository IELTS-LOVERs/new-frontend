"use client"

import { QueryError, DetailSkeleton } from "@/components/shared/query-states"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { parseAsString, useQueryState } from "nuqs"
import { PageHeader } from "@/components/shared/page-header"
import { StatCard } from "@/components/shared/stat-card"
import { WritingPendingBadge, SuspiciousBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  IconAlertTriangle,
  IconAward,
  IconChevronLeft,
  IconCircleCheck,
  IconClock,
  IconCopy,
  IconFlag,
  IconMaximize,
  IconRefresh,
  IconShield,
  IconWifiOff,
  type TablerIcon,
} from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import { formatBand, formatDate, formatDurationHuman, isSuspiciouslyFast } from "@/lib/format"
import type { AntiCheatEvent, AttemptResult } from "@/lib/api/types"
import { useAttemptResultQuery, useAttemptEventsQuery, useAttemptReviewQuery } from "@/hooks/use-attempts"
import { AttemptReviewView } from "@/features/exam-engine/components/attempt-review-view"
import { IconEye } from "@tabler/icons-react"

const EVENT_META: Record<
  AntiCheatEvent["type"],
  { label: string; icon: TablerIcon; tone: "warning" | "danger" | "neutral" }
> = {
  TAB_SWITCH: { label: "Rời tab / chuyển cửa sổ", icon: IconAlertTriangle, tone: "warning" },
  WINDOW_BLUR: { label: "Mất focus cửa sổ", icon: IconAlertTriangle, tone: "warning" },
  FULLSCREEN_EXIT: { label: "Thoát toàn màn hình", icon: IconMaximize, tone: "danger" },
  RELOAD: { label: "Tải lại trang", icon: IconRefresh, tone: "warning" },
  COPY: { label: "Sao chép nội dung", icon: IconCopy, tone: "danger" },
  PASTE: { label: "Dán văn bản", icon: IconCopy, tone: "danger" },
  CUT: { label: "Cắt văn bản", icon: IconCopy, tone: "danger" },
  CONTEXT_MENU: { label: "Mở menu chuột phải", icon: IconFlag, tone: "warning" },
  INTERRUPTION: { label: "Gián đoạn kết nối", icon: IconWifiOff, tone: "neutral" },
}

const ANSWER_FILTERS = [
  { value: "all", label: "Tất cả" },
  { value: "wrong", label: "Sai" },
  { value: "correct", label: "Đúng" },
  { value: "blank", label: "Bỏ trống" },
]



export default function TeacherSubmissionDetailPage() {
  const params = useParams<{ attemptId: string }>()
  const attemptId = params.attemptId

  const resultQuery = useAttemptResultQuery(attemptId)
  const eventsQuery = useAttemptEventsQuery(attemptId)

  const [tab, setTab] = useQueryState("tab", parseAsString.withDefault("answers"))
  const [answerFilter, setAnswerFilter] = useQueryState("filter", parseAsString.withDefault("all"))
  const reviewQuery = useAttemptReviewQuery(attemptId, tab === "review")

  if (resultQuery.isLoading) return <DetailSkeleton />
  if (resultQuery.isError) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <QueryError error={resultQuery.error} onRetry={() => resultQuery.refetch()} />
      </div>
    )
  }

  const result: AttemptResult | undefined = resultQuery.data
  if (!result) return null

  const events = eventsQuery.data?.events ?? []
  const suspicious = eventsQuery.data?.suspicious ?? false
  const eventsSummary = eventsQuery.data?.summary ?? null

  const studentName = result.studentName ?? "Học sinh"
  const examTitle = result.examTitle ?? "Bài thi"
  const submittedAt = result.submittedAt ?? null
  const startedAt = result.startedAt ?? null

  const durationSeconds =
    result.durationSeconds ??
    (startedAt && submittedAt
      ? Math.max(0, Math.round((new Date(submittedAt).getTime() - new Date(startedAt).getTime()) / 1000))
      : null)

  const objectiveDetails = result.details.filter(
    (d) => !(d.skill === "writing" || d.groupType?.startsWith("writing"))
  )
  const listeningDetails = result.details.filter((d) => d.skill === "listening")
  const readingDetails = result.details.filter((d) => d.skill === "reading")
  const writingDetails = result.details.filter(
    (d) => d.skill === "writing" || d.groupType?.startsWith("writing")
  )
  const hasWriting = writingDetails.length > 0 || result.writingReview != null

  const objectiveCount = objectiveDetails.length
  const answeredCount = objectiveDetails.filter((d) =>
    Boolean(d.studentAnswer?.trim())
  ).length
  const correct =
    result.correctCount ?? objectiveDetails.filter((d) => d.isCorrect).length
  const blank =
    result.blankCount ??
    objectiveDetails.filter((d) => !d.studentAnswer || !d.studentAnswer.trim()).length
  const wrong =
    result.wrongCount ??
    objectiveDetails.filter(
      (d) => !d.isCorrect && Boolean(d.studentAnswer && d.studentAnswer.trim())
    ).length
  const objectiveTotal = result.totalPoints ?? objectiveDetails.length
  const rawScore =
    result.rawScore ??
    (result.scores.listeningRaw ?? 0) + (result.scores.readingRaw ?? 0)
  const percentage =
    result.percentage ??
    (objectiveTotal > 0 ? Math.round((rawScore / objectiveTotal) * 100) : 0)
  const isRawPractice =
    result.scoreMode === "raw" || result.examKind === "practice"

  const isTooFast = isSuspiciouslyFast(durationSeconds, objectiveCount)

  const writingGraded = !!result.writingReview

  const filteredDetails = result.details.filter((d) => {
    if (answerFilter === "correct") return d.isCorrect
    if (answerFilter === "wrong") return !d.isCorrect && !!d.studentAnswer
    if (answerFilter === "blank") return !d.studentAnswer
    return true
  })

  const tabSwitches = eventsSummary
    ? eventsSummary.tabSwitchOrBlur
    : events.filter((e) => e.type === "TAB_SWITCH" || e.type === "WINDOW_BLUR").length
  const pastes = eventsSummary
    ? eventsSummary.paste
    : events.filter((e) => e.type === "PASTE").length
  const fullscreenExits = eventsSummary
    ? eventsSummary.fullscreenExit
    : events.filter((e) => e.type === "FULLSCREEN_EXIT").length
  const totalEvents = eventsSummary ? eventsSummary.totalEvents : events.length

  const timeHint = isTooFast ? (
    <span className="flex items-center gap-1 font-semibold text-[var(--warning)]">
      <IconAlertTriangle size={12} /> Bất thường (&lt; 5 phút)
    </span>
  ) : startedAt && submittedAt ? (
    `Bắt đầu ${formatDate(startedAt).split(" ")[1] ?? ""} · Nộp ${formatDate(submittedAt).split(" ")[1] ?? ""}`
  ) : result.examDurationMinutes ? (
    `Thời lượng đề: ${result.examDurationMinutes} phút`
  ) : (
    "Thời gian hoàn thành"
  )

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/teacher" },
          { label: "Bài nộp & Chấm điểm", href: "/teacher/submissions" },
          { label: studentName },
        ]}
        title="Chi tiết bài nộp"
        description={
          <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">{studentName}</span>
            <span>·</span>
            <span>{examTitle}</span>
            {durationSeconds !== null && durationSeconds !== undefined && (
              <>
                <span>·</span>
                <span className="flex items-center gap-1 font-semibold text-foreground">
                  <IconClock size={13} className="text-muted-foreground" />
                  Làm bài: {formatDurationHuman(durationSeconds)}
                </span>
              </>
            )}
            {submittedAt && (
              <>
                <span>·</span>
                <span className="flex items-center gap-1">
                  Nộp {formatDate(submittedAt)}
                </span>
              </>
            )}
            {isTooFast && (
              <Badge variant="destructive" className="gap-1 text-[11px] font-semibold">
                <IconAlertTriangle size={12} /> Nộp quá nhanh
              </Badge>
            )}
            {suspicious && <SuspiciousBadge label="Cần kiểm tra" />}
            {totalEvents > 0 && !suspicious && (
              <SuspiciousBadge label={`${totalEvents} sự kiện`} />
            )}
          </span>
        }
        actions={
          <>
            <Button variant="outline" size="sm" className="gap-1.5" asChild>
              <Link href="/teacher/submissions">
                <IconChevronLeft size={15} /> Danh sách
              </Link>
            </Button>
            {hasWriting && !writingGraded && (
              <Button variant="default" size="sm" className="gap-1.5 font-semibold" asChild>
                <Link href={`/teacher/grading/${attemptId}`}>
                  <IconAward size={15} /> Chấm Writing
                </Link>
              </Button>
            )}
            {hasWriting && writingGraded && (
              <Button variant="outline" size="sm" className="gap-1.5 font-medium" asChild>
                <Link href={`/teacher/grading/${attemptId}`}>
                  <IconAward size={15} /> Xem / Sửa chấm Writing
                </Link>
              </Button>
            )}
          </>
        }
      />

      {/* Thống kê kết quả & Thời gian làm bài */}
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
            value={writingDetails.length}
            icon={IconCircleCheck}
            hint="Luyện tập Writing"
          />
          <StatCard
            label="Thời gian làm bài"
            value={formatDurationHuman(durationSeconds)}
            icon={IconClock}
            className={cn(isTooFast && "border-[var(--warning)]/40 bg-[var(--warning-bg)] text-[var(--warning)]")}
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
              listeningDetails.length > 0 && readingDetails.length === 0
                ? "Luyện tập Listening"
                : readingDetails.length > 0 && listeningDetails.length === 0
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
            className={cn(isTooFast && "border-[var(--warning)]/40 bg-[var(--warning-bg)] text-[var(--warning)]")}
            hint={timeHint}
          />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard
            label="Listening"
            value={formatBand(result.scores.listeningBand)}
            icon={IconAward}
            hint={`${result.scores.listeningRaw ?? 0}/${listeningDetails.length || 40} đúng`}
          />
          <StatCard
            label="Reading"
            value={formatBand(result.scores.readingBand)}
            icon={IconAward}
            hint={`${result.scores.readingRaw ?? 0}/${readingDetails.length || 40} đúng`}
          />
          <StatCard
            label="Writing"
            value={hasWriting ? (writingGraded ? formatBand(result.scores.writingBand) : "—") : "—"}
            icon={IconAward}
            hint={!hasWriting ? "Không gồm Writing" : writingGraded ? "Đã chấm" : "Chờ chấm"}
          />
          <StatCard
            label="Overall"
            value={result.scores.overallBand != null ? formatBand(result.scores.overallBand) : "—"}
            icon={IconAward}
            accent
            hint="Điểm tổng"
          />
          <StatCard
            label="Thời gian làm bài"
            value={formatDurationHuman(durationSeconds)}
            icon={IconClock}
            className={cn(isTooFast && "border-[var(--warning)]/40 bg-[var(--warning-bg)] text-[var(--warning)]")}
            hint={timeHint}
          />
        </div>
      )}

      {/* Cảnh báo nộp bài quá nhanh */}
      {isTooFast && (
        <div className="flex items-start gap-3 rounded-xl border border-[var(--warning)]/40 bg-[var(--warning-bg)] p-4">
          <IconAlertTriangle size={20} className="mt-0.5 shrink-0 text-[var(--warning)]" />
          <div className="space-y-1 text-xs sm:text-sm">
            <p className="font-bold text-foreground flex items-center gap-2">
              <span>Cảnh báo: Thời gian làm bài bất thường</span>
              <Badge variant="destructive" className="text-[10px] py-0 px-1.5 font-semibold">
                Nộp bài trong {formatDurationHuman(durationSeconds)}
              </Badge>
            </p>
            <p className="text-foreground/80 leading-relaxed text-xs">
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
        <Card className="border-[var(--warning)]/40 bg-[var(--warning-bg)]">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="font-heading text-sm font-semibold text-foreground">
                Bài viết Writing đang chờ chấm
              </p>
              <p className="text-xs text-muted-foreground">
                Mở giao diện chấm điểm để chấm Task 1, Task 2 và cập nhật điểm Overall cho học sinh.
              </p>
            </div>
            <Button size="sm" className="gap-1.5 font-semibold shrink-0" asChild>
              <Link href={`/teacher/grading/${attemptId}`}>
                <IconAward size={15} /> Chấm Writing
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {hasWriting && writingGraded && result.writingReview && (
        <Card className="border-border">
          <CardHeader className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <IconAward size={18} className="text-primary" />
              <div>
                <CardTitle className="font-heading text-sm font-bold">
                  Đánh giá &amp; Nhận xét Writing
                </CardTitle>
                <CardDescription className="text-xs">
                  Kết quả chấm Task 1, Task 2 và nhận xét chung
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="font-mono font-semibold text-xs text-primary">
                Band {formatBand(result.writingReview.overallWritingScore)}
              </Badge>
              <Button variant="outline" size="sm" className="gap-1.5 text-xs" asChild>
                <Link href={`/teacher/grading/${attemptId}`}>
                  <IconAward size={14} /> Xem / Sửa chấm Writing
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {result.writingReview.task1 && (
                <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">Task 1</span>
                    <Badge variant="outline" className="font-mono text-xs font-semibold">
                      Band {formatBand(result.writingReview.task1.score)}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {result.writingReview.task1.comment || "Chưa có nhận xét chi tiết."}
                  </p>
                </div>
              )}
              {result.writingReview.task2 && (
                <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">Task 2</span>
                    <Badge variant="outline" className="font-mono text-xs font-semibold">
                      Band {formatBand(result.writingReview.task2.score)}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {result.writingReview.task2.comment || "Chưa có nhận xét chi tiết."}
                  </p>
                </div>
              )}
            </div>
            {result.writingReview.generalFeedback && (
              <div className="rounded-xl border border-border bg-muted/30 p-3.5 text-xs leading-relaxed">
                <span className="mb-1 block font-semibold text-foreground">Nhận xét chung</span>
                <p className="text-muted-foreground">{result.writingReview.generalFeedback}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <TabsList className="bg-muted/50 p-1">
          <TabsTrigger value="answers" className="text-xs">
            Bài làm ({result.details.length})
          </TabsTrigger>
          <TabsTrigger value="review" className="gap-1.5 text-xs">
            <IconEye size={13} />
            Xem lại đề &amp; bài làm
          </TabsTrigger>
          <TabsTrigger value="log" className="gap-1.5 text-xs">
            <IconShield size={13} />
            Nhật ký hành vi
            {totalEvents > 0 && (
              <Badge variant="destructive" className="px-1.5 py-0 text-[10px]">{totalEvents}</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="review" className="space-y-4">
          {reviewQuery.isLoading ? (
            <DetailSkeleton />
          ) : reviewQuery.isError || !reviewQuery.data ? (
            <QueryError
              error={reviewQuery.error}
              onRetry={() => reviewQuery.refetch()}
            />
          ) : (
            <AttemptReviewView
              review={reviewQuery.data}
              result={result}
              attemptId={attemptId}
            />
          )}
        </TabsContent>

        <TabsContent value="answers" className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {ANSWER_FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setAnswerFilter(f.value === "all" ? null : f.value)}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                  answerFilter === f.value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-muted-foreground hover:text-foreground"
                )}
              >
                {f.label}
                {f.value === "correct" && ` (${correct})`}
                {f.value === "wrong" && ` (${wrong})`}
                {f.value === "blank" && ` (${blank})`}
              </button>
            ))}
          </div>

          <Card className="border-border">
            <CardContent className="divide-y divide-border p-0">
              {filteredDetails.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  Không có câu trả lời ở mục này.
                </p>
              ) : (
                filteredDetails.map((d) => (
                  <div key={d.questionId} className="flex items-start gap-3 p-4">
                    <span
                      className={cn(
                        "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full",
                        d.isCorrect ? "bg-[var(--success-bg)] text-[var(--success)]" : "bg-destructive/10 text-destructive"
                      )}
                    >
                      {d.isCorrect ? <IconCircleCheck size={14} /> : <IconAlertTriangle size={14} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {d.questionNumber ? `Câu ${d.questionNumber}` : d.questionId}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-muted-foreground">
                          Học sinh:{" "}
                          <span className={cn("font-mono font-semibold", d.isCorrect ? "text-[var(--success)]" : "text-destructive")}>
                            {d.studentAnswer || "(bỏ trống)"}
                          </span>
                        </span>
                        {!d.isCorrect && (
                          <span className="text-muted-foreground">
                            · Đáp án: <span className="font-mono font-semibold text-foreground">{d.acceptedAnswers.join(" / ")}</span>
                          </span>
                        )}
                      </div>
                      {!d.isCorrect && d.explanation && (
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          <span className="font-medium">Giải thích:</span> {d.explanation}
                        </p>
                      )}
                    </div>
                    {!writingGraded &&
                      (d.skill === "writing" || Boolean(d.groupType?.startsWith("writing"))) && (
                        <WritingPendingBadge />
                      )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="log" className="space-y-4">
          {eventsQuery.isLoading ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-28 w-full rounded-xl" />
                ))}
              </div>
              <Skeleton className="h-64 w-full rounded-xl" />
            </div>
          ) : eventsQuery.isError ? (
            <QueryError error={eventsQuery.error} onRetry={() => eventsQuery.refetch()} />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
                <StatCard label="Tổng sự kiện" value={totalEvents} icon={IconShield} accent />
                <StatCard
                  label="Thời gian hoàn thành"
                  value={formatDurationHuman(durationSeconds)}
                  icon={IconClock}
                  className={cn(isTooFast && "border-[var(--warning)]/40 bg-[var(--warning-bg)] text-[var(--warning)]")}
                  hint={isTooFast ? "Bất thường (< 5 phút)" : "Thời gian làm bài"}
                />
                <StatCard label="Rời tab" value={tabSwitches} icon={IconAlertTriangle} hint="Lần chuyển cửa sổ" />
                <StatCard label="Dán văn bản" value={pastes} icon={IconCopy} hint="Lần dán" />
                <StatCard label="Thoát toàn màn hình" value={fullscreenExits} icon={IconMaximize} hint="Lần thoát" />
              </div>

              <Card className="border-border">
                <CardHeader className="border-b border-border pb-3">
                  <CardTitle className="font-heading text-sm font-bold">Dòng thời gian sự kiện</CardTitle>
                  <CardDescription className="text-xs">
                    Ghi nhận tự động trong quá trình làm bài. Ngôn ngữ trung tính — cần kiểm tra, không kết luận gian lận.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-5">
                  {events.length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                      Không ghi nhận sự kiện bất thường nào.
                    </p>
                  ) : (
                    <ol className="relative space-y-5 border-l border-border pl-6">
                      {events.map((ev, idx) => {
                        const meta = EVENT_META[ev.type]
                        return (
                          <li key={ev.id ?? `${ev.type}-${idx}`} className="relative">
                            <span
                              className={cn(
                                "absolute -left-[31px] flex size-6 items-center justify-center rounded-full ring-4 ring-background",
                                meta.tone === "danger"
                                  ? "bg-destructive/10 text-destructive"
                                  : meta.tone === "warning"
                                    ? "bg-[var(--warning-bg)] text-[var(--warning)]"
                                    : "bg-muted text-muted-foreground"
                              )}
                            >
                              <meta.icon size={13} />
                            </span>
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-medium text-foreground">{meta.label}</p>
                              <span className="font-mono text-[11px] text-muted-foreground">
                                {formatDate(ev.timestamp)}
                              </span>
                            </div>
                            {typeof ev.metadata?.durationMs === "number" && (
                              <p className="mt-0.5 text-[11px] text-muted-foreground">
                                Rời {Math.round(ev.metadata.durationMs / 1000)} giây
                              </p>
                            )}
                            {typeof ev.metadata?.target === "string" && (
                              <p className="mt-0.5 text-[11px] text-muted-foreground">
                                Tại: {ev.metadata.target.replace(/_/g, " ")}
                              </p>
                            )}
                          </li>
                        )
                      })}
                    </ol>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
