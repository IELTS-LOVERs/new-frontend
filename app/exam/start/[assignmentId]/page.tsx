"use client"

import * as React from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  IconAlertTriangle,
  IconAward,
  IconChevronLeft,
  IconCircleCheck,
  IconClockHour4,
  IconPlayerPause,
  IconPlayerPlay,
  IconRefresh,
  IconVolume,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { useQuery } from "@tanstack/react-query"
import { BrandLogo } from "@/components/layout/brand-logo"
import { useMyAssignmentsQuery } from "@/hooks/use-assignments"
import { useAttemptResultQuery, useStartAttemptMutation } from "@/hooks/use-attempts"
import { requestFullscreenSafe } from "@/features/exam-engine/lib/fullscreen"
import { SOUND_CHECK_AUDIO_URL } from "@/features/exam-engine/lib/sound-check"
import { getExamDetailApi } from "@/lib/api/attempts"
import { ApiError } from "@/lib/api/client"
import { formatDate } from "@/lib/format"
import type { AttemptResult, CandidateExam, MyAssignment } from "@/lib/api/types"

function isDeadlineOverdue(deadline: string | null | undefined): boolean {
  if (!deadline) return false
  const ms = new Date(deadline).getTime()
  return Number.isFinite(ms) && ms < Date.now()
}

export default function ExamLobbyPage() {
  const params = useParams<{ assignmentId: string }>()
  const assignmentId = params.assignmentId

  return <RealLobby assignmentId={assignmentId} />
}

function RealLobby({ assignmentId }: { assignmentId: string }) {
  const router = useRouter()
  const myAssignmentsQuery = useMyAssignmentsQuery({}, true)
  const startAttemptMutation = useStartAttemptMutation()

  const assignment = React.useMemo(
    () => (myAssignmentsQuery.data ?? []).find((a) => a.id === assignmentId) ?? null,
    [myAssignmentsQuery.data, assignmentId]
  )

  const examQuery = useQuery({
    queryKey: ["exams", "detail", assignment?.examId ?? ""] as const,
    queryFn: () => getExamDetailApi(assignment!.examId),
    enabled: !!assignment,
    staleTime: 60_000,
    retry: 0,
  })

  const shouldLoadResult = Boolean(
    assignment &&
      assignment.attemptId &&
      (assignment.submissionStatus === "submitted" || assignment.submissionStatus === "expired")
  )
  const resultQuery = useAttemptResultQuery(
    assignment?.attemptId ?? "",
    shouldLoadResult
  )

  const exam = examQuery.data ?? null
  const loadError = examQuery.error
    ? examQuery.error instanceof ApiError
      ? examQuery.error.message
      : "Không tải được thông tin đề thi."
    : null
  const loadingExam = examQuery.isLoading

  const isLoading = myAssignmentsQuery.isLoading || loadingExam
  const isNotFound =
    myAssignmentsQuery.isSuccess && !assignment ? "Không tìm thấy bài tập này trong danh sách của bạn." : null
  const isError = myAssignmentsQuery.isError
    ? "Không tải được danh sách bài tập."
    : (isNotFound ?? loadError)

  const handleStartExam = async () => {
    if (!assignment || !exam) return
    try {
      if (exam.kind === "mock") {
        void requestFullscreenSafe("exam-start")
      }
      const result = await startAttemptMutation.mutateAsync({
        examId: assignment.examId,
        assignmentId: assignment.id,
      })
      router.replace(`/exam/${result.attemptId}`)
    } catch (err) {
      if (err instanceof ApiError) {
        const code = err.code
        if (code === "EXAM_NOT_OPENED") {
          toast.error("Đề thi chưa mở", { description: err.message })
        } else if (code === "EXAM_CLOSED" || code === "ASSIGNMENT_DEADLINE_PASSED") {
          toast.error("Đã quá hạn làm bài", { description: err.message })
        } else if (code === "ASSIGNMENT_MAX_ATTEMPTS_REACHED") {
          toast.error("Bạn đã dùng hết lượt làm bài", { description: err.message })
        } else if (code === "EXAM_NOT_PUBLISHED" || code === "NOT_FOUND" || code === "FORBIDDEN") {
          toast.error("Bài thi không khả dụng", { description: err.message })
        } else {
          toast.error("Không thể bắt đầu bài thi", { description: err.message })
        }
      } else {
        toast.error("Không thể bắt đầu bài thi")
      }
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-6 bg-muted/20">
        <div className="w-full max-w-2xl space-y-6">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-80 w-full" />
        </div>
      </div>
    )
  }

  if (isError || !exam || !assignment) {
    const canRetry = myAssignmentsQuery.isError || Boolean(examQuery.error)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-6 bg-muted/20">
        <Card className="w-full max-w-md border-destructive/40">
          <CardContent className="p-6 text-center space-y-3">
            <IconAlertTriangle size={32} className="mx-auto text-destructive" />
            <h1 className="font-heading font-semibold text-base">Không thể mở phòng chờ thi</h1>
            <p className="text-xs text-muted-foreground">{isError ?? "Không có dữ liệu đề thi."}</p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {canRetry && (
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => {
                    void myAssignmentsQuery.refetch()
                    if (assignment) void examQuery.refetch()
                  }}
                  className="gap-1.5"
                >
                  <IconRefresh size={14} />
                  <span>Thử lại</span>
                </Button>
              )}
              <Button variant="outline" size="sm" asChild>
                <Link href="/student/exams">Về danh sách đề thi</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <LobbyUI
      exam={exam}
      assignment={assignment}
      result={resultQuery.data}
      isLoadingResult={shouldLoadResult && resultQuery.isLoading}
      isResultError={shouldLoadResult && resultQuery.isError}
      onRetryResult={() => void resultQuery.refetch()}
      isPending={startAttemptMutation.isPending}
      onStart={handleStartExam}
    />
  )
}

// ─── Shared lobby UI (dùng cho cả mock & real) ──────────────
function LobbyUI({
  exam,
  assignment,
  result,
  isLoadingResult,
  isResultError,
  onRetryResult,
  isPending,
  onStart,
}: {
  exam: CandidateExam
  assignment: MyAssignment
  result?: AttemptResult
  isLoadingResult: boolean
  isResultError: boolean
  onRetryResult: () => void
  isPending: boolean
  onStart: () => void
}) {
  const [isPlayingAudio, setIsPlayingAudio] = React.useState(false)
  const [hasTestedAudio, setHasTestedAudio] = React.useState(false)
  const [hasAgreedRules, setHasAgreedRules] = React.useState(false)
  const audioRef = React.useRef<HTMLAudioElement | null>(null)

  const toggleSoundCheck = () => {
    const audio = audioRef.current
    if (!audio) return

    if (isPlayingAudio) {
      audio.pause()
      audio.currentTime = 0
      setIsPlayingAudio(false)
    } else {
      audio
        .play()
        .then(() => {
          setIsPlayingAudio(true)
          setHasTestedAudio(true)
        })
        .catch(() => {
          toast.error("Không thể phát âm thanh kiểm tra")
          setIsPlayingAudio(false)
        })
    }
  }

  // Buffer the clip as soon as the lobby opens so the first click plays
  // instantly, even on a slow mobile connection.
  React.useEffect(() => {
    const audio = new Audio()
    audio.preload = "auto"
    audio.src = SOUND_CHECK_AUDIO_URL
    audio.onended = () => setIsPlayingAudio(false)
    audioRef.current = audio
    return () => {
      audio.pause()
      audio.currentTime = 0
      audioRef.current = null
    }
  }, [])

  const sectionsBySkill = exam.sections.reduce<Record<string, { parts: number; questions: number }>>(
    (acc, sec) => {
      const key = sec.skill
      if (!acc[key]) acc[key] = { parts: 0, questions: 0 }
      acc[key].parts += 1
      acc[key].questions += (sec.questionGroups ?? []).reduce(
        (sum, g) => sum + g.questions.length,
        0
      )
      return acc
    },
    {}
  )
  const hasListening = !!sectionsBySkill.listening
  const deadlinePassed = isDeadlineOverdue(assignment.deadline)
  const isExpiredStatus = assignment.submissionStatus === "expired"
  const isSubmittedStatus = assignment.submissionStatus === "submitted"
  const isInProgressStatus = assignment.submissionStatus === "in_progress"
  const canRetake = result?.canRetake === true
  const showExpiredResultError =
    !isLoadingResult &&
    !deadlinePassed &&
    isExpiredStatus &&
    Boolean(assignment.attemptId) &&
    isResultError
  const showDeadlineBlocked = !isLoadingResult && deadlinePassed
  const showExpiredBlocked =
    !isLoadingResult &&
    !deadlinePassed &&
    isExpiredStatus &&
    !showExpiredResultError &&
    !canRetake
  const showSubmittedCompleted =
    !isLoadingResult && !showDeadlineBlocked && isSubmittedStatus && !canRetake
  const showInProgress = !isLoadingResult && !showDeadlineBlocked && isInProgressStatus

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-6 bg-muted/20">
      <div className="w-full max-w-2xl space-y-6 animate-fade-in">
        {/* Top header */}
        <div className="flex items-center justify-between">
          <BrandLogo href="/student" />
          <Button variant="ghost" size="sm" asChild className="gap-1 text-xs">
            <Link href="/student/exams">
              <IconChevronLeft size={16} />
              <span>Thoát ra danh sách đề thi</span>
            </Link>
          </Button>
        </div>

        {/* Exam Information Card */}
        <Card className="border border-border bg-card shadow-xs">
          <CardHeader className="flex-col items-stretch border-b border-border pb-4">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="outline" className="text-primary font-semibold border-primary/30 bg-primary/5">
                Phòng thi trực tuyến
              </Badge>
              <span className="text-xs font-mono text-muted-foreground flex items-center gap-1.5">
                <IconClockHour4 size={14} />
                Thời lượng: {exam.durationMinutes} phút
              </span>
            </div>
            <CardTitle className="font-heading text-2xl font-extrabold text-foreground mt-2">
              {exam.title}
            </CardTitle>
            <CardDescription className="text-xs leading-relaxed text-muted-foreground">
              GV: {assignment.teacherName}
              {assignment.className ? ` · Lớp ${assignment.className}` : ""}
            </CardDescription>
          </CardHeader>

          <CardContent className="p-6 space-y-6">
            {/* Sections summary */}
            <div className="grid grid-cols-3 gap-3 text-center">
              {(["listening", "reading", "writing"] as const).map((skill) => {
                const agg = sectionsBySkill[skill]
                return (
                  <div
                    key={skill}
                    className="rounded-xl border border-border bg-muted/30 p-3 transition-colors"
                  >
                    <span className="text-xs text-muted-foreground font-medium block capitalize">
                      {skill}
                    </span>
                    <span className="font-mono text-sm font-bold text-foreground mt-0.5 block">
                      {agg
                        ? skill === "writing"
                          ? `${agg.questions} task`
                          : `${agg.parts} phần · ${agg.questions} câu`
                        : "—"}
                    </span>
                  </div>
                )
              })}
            </div>

            {/* Sound Check Box */}
            {hasListening && (
              <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <IconVolume size={20} className="text-primary" />
                    <span className="font-heading font-bold text-sm text-foreground">
                      Kiểm tra tai nghe / âm thanh
                    </span>
                  </div>
                  {hasTestedAudio && (
                    <Badge
                      variant="secondary"
                      className="gap-1 text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 text-xs font-medium"
                    >
                      <IconCircleCheck size={14} aria-hidden />
                      <span>Đã kiểm tra</span>
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Đảm bảo bạn đeo tai nghe và nghe rõ âm lượng trước khi bắt đầu bài thi Listening.
                </p>
                <Button
                  variant={isPlayingAudio ? "destructive" : "outline"}
                  size="sm"
                  onClick={toggleSoundCheck}
                  className="gap-2 text-xs font-semibold"
                >
                  {isPlayingAudio ? <IconPlayerPause size={14} /> : <IconPlayerPlay size={14} />}
                  <span>{isPlayingAudio ? "Dừng âm thanh thử" : "Phát âm thanh thử nghiệm"}</span>
                </Button>
              </div>
            )}

            {isLoadingResult ? (
              <Skeleton className="h-24 w-full rounded-xl" />
            ) : showExpiredResultError ? (
              <div className="rounded-xl border border-border bg-muted/20 p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <IconAlertTriangle
                    size={20}
                    className="mt-0.5 shrink-0 text-[var(--warning)]"
                    aria-hidden
                  />
                  <div className="space-y-1">
                    <p className="font-heading text-sm font-bold text-foreground">
                      Lượt làm bài trước đã hết giờ
                    </p>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Không kiểm tra được trạng thái làm lại lúc này. Bạn có thể thử lại hoặc xem
                      kết quả lượt trước.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="default"
                    size="sm"
                    onClick={onRetryResult}
                    className="gap-1.5 text-xs font-semibold"
                  >
                    <IconRefresh size={14} />
                    <span>Thử lại</span>
                  </Button>
                  {assignment.attemptId && (
                    <Button variant="outline" size="sm" asChild className="gap-1.5 text-xs">
                      <Link href={`/student/results/${assignment.attemptId}`}>
                        <IconAward size={14} />
                        <span>Xem kết quả</span>
                      </Link>
                    </Button>
                  )}
                  <Button variant="outline" size="sm" asChild className="text-xs">
                    <Link href="/student/exams">Về danh sách đề thi</Link>
                  </Button>
                </div>
              </div>
            ) : showDeadlineBlocked ? (
              <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <IconAlertTriangle size={20} className="mt-0.5 shrink-0 text-destructive" aria-hidden />
                  <div className="space-y-1">
                    <p className="font-heading text-sm font-bold text-foreground">
                      Bài tập đã quá hạn nộp
                    </p>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {assignment.deadline
                        ? `Hạn nộp đã kết thúc lúc ${formatDate(assignment.deadline)}.`
                        : "Thời hạn làm bài tập này đã kết thúc."}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {assignment.attemptId && (isSubmittedStatus || isExpiredStatus) && (
                    <Button variant="default" size="sm" asChild className="gap-1.5 text-xs font-semibold">
                      <Link href={`/student/results/${assignment.attemptId}`}>
                        <IconAward size={14} />
                        <span>Xem kết quả</span>
                      </Link>
                    </Button>
                  )}
                  <Button variant="outline" size="sm" asChild className="text-xs">
                    <Link href="/student/exams">Về danh sách đề thi</Link>
                  </Button>
                </div>
              </div>
            ) : showExpiredBlocked ? (
              <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <IconAlertTriangle size={20} className="mt-0.5 shrink-0 text-destructive" aria-hidden />
                  <div className="space-y-1">
                    <p className="font-heading text-sm font-bold text-foreground">
                      {assignment.attemptId ? "Lượt làm bài trước đã hết giờ" : "Bài tập đã hết giờ"}
                    </p>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {assignment.attemptId
                        ? result?.maxAttempts != null
                          ? `Bạn đã sử dụng hết ${result.attemptsUsed ?? result.maxAttempts}/${result.maxAttempts} lượt làm bài cho phép.`
                          : "Bạn đã hết lượt làm bài cho bài tập này."
                        : "Thời hạn làm bài cho bài tập này có thể đã kết thúc."}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {assignment.attemptId && (
                    <Button variant="default" size="sm" asChild className="gap-1.5 text-xs font-semibold">
                      <Link href={`/student/results/${assignment.attemptId}`}>
                        <IconAward size={14} />
                        <span>Xem kết quả</span>
                      </Link>
                    </Button>
                  )}
                  <Button variant="outline" size="sm" asChild className="text-xs">
                    <Link href="/student/exams">Về danh sách đề thi</Link>
                  </Button>
                </div>
              </div>
            ) : showSubmittedCompleted ? (
              <div className="rounded-xl border border-border bg-muted/20 p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <IconCircleCheck size={20} className="mt-0.5 shrink-0 text-[var(--success)]" aria-hidden />
                  <div className="space-y-1">
                    <p className="font-heading text-sm font-bold text-foreground">
                      Bạn đã hoàn thành bài tập này
                    </p>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {result?.maxAttempts != null
                        ? `Đã sử dụng ${result.attemptsUsed ?? 1}/${result.maxAttempts} lượt làm bài.`
                        : "Bài làm của bạn đã được ghi nhận trên hệ thống."}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {assignment.attemptId && (
                    <Button variant="default" size="sm" asChild className="gap-1.5 text-xs font-semibold">
                      <Link href={`/student/results/${assignment.attemptId}`}>
                        <IconAward size={14} />
                        <span>Xem kết quả &amp; coi lại bài làm</span>
                      </Link>
                    </Button>
                  )}
                  {isResultError && (
                    <Button variant="outline" size="sm" onClick={onRetryResult} className="gap-1.5 text-xs">
                      <IconRefresh size={14} />
                      <span>Thử lại</span>
                    </Button>
                  )}
                  <Button variant="outline" size="sm" asChild className="text-xs">
                    <Link href="/student/exams">Về danh sách đề thi</Link>
                  </Button>
                </div>
              </div>
            ) : showInProgress ? (
              <>
                <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 space-y-1">
                  <p className="font-heading text-sm font-semibold text-foreground">
                    Bạn đang có lượt làm bài chưa nộp
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Bấm Tiếp tục để quay lại bài làm và khôi phục các đáp án đã lưu.
                  </p>
                </div>

                <Button
                  size="lg"
                  variant="default"
                  disabled={isPending}
                  onClick={onStart}
                  className="w-full h-12 text-base font-bold shadow-xs gap-2"
                >
                  <IconPlayerPlay size={18} />
                  <span>{isPending ? "Đang vào phòng thi…" : "Tiếp tục làm bài"}</span>
                </Button>
              </>
            ) : (
              <>
                {canRetake && assignment.attemptId && (
                  <div className="flex flex-col gap-2 rounded-xl border border-primary/30 bg-primary/5 p-4 text-xs sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-0.5">
                      <p className="font-semibold text-foreground">
                        {result?.maxAttempts != null
                          ? isExpiredStatus
                            ? `Lượt làm bài trước đã hết giờ (${result.attemptsUsed ?? 1}/${result.maxAttempts} lượt) — còn lượt làm lại`
                            : `Bạn đã nộp ${result.attemptsUsed ?? 1}/${result.maxAttempts} lượt — còn lượt làm lại`
                          : isExpiredStatus
                            ? "Lượt làm bài trước đã hết giờ — còn lượt làm lại"
                            : "Bạn đã nộp bài trước đó — còn lượt làm lại"}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Xác nhận quy chế bên dưới để bắt đầu lượt làm mới.
                      </p>
                    </div>
                    <Button variant="outline" size="sm" asChild className="shrink-0 text-xs">
                      <Link href={`/student/results/${assignment.attemptId}`}>
                        Xem kết quả lần trước
                      </Link>
                    </Button>
                  </div>
                )}

                {/* Exam Rules */}
                <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 space-y-2 text-xs text-muted-foreground">
                  <span className="font-semibold text-amber-700 dark:text-orange-400 flex items-center gap-1.5">
                    <IconAlertTriangle size={16} />
                    Quy chế phòng thi IELTS LOVERs:
                  </span>
                  <ul className="list-disc list-inside space-y-1 text-foreground/85 pl-1 leading-relaxed">
                    <li>
                      Đồng hồ đếm ngược được tính theo máy chủ và <strong>không dừng lại</strong> khi tải lại
                      trang.
                    </li>
                    <li>
                      Hệ thống tự động lưu đáp án sau mỗi 2.5 giây. Nếu mất kết nối, dữ liệu vẫn được lưu an
                      toàn trên máy.
                    </li>
                    <li>
                      Không chuyển tab hoặc thoát toàn màn hình; mọi hành vi bất thường sẽ được ghi nhận vào
                      nhật ký nộp bài.
                    </li>
                    <li>Khi hết thời gian, bài thi sẽ tự động khóa và nộp kết quả lên hệ thống.</li>
                  </ul>
                </div>

                {/* Agreement checkbox */}
                <label className="flex items-start gap-3 cursor-pointer text-xs select-none rounded-lg p-1 hover:bg-foreground/5 transition-colors">
                  <input
                    type="checkbox"
                    checked={hasAgreedRules}
                    onChange={(e) => setHasAgreedRules(e.target.checked)}
                    className="mt-0.5 size-4 rounded-md border-[1.5px] border-border-strong text-primary accent-primary cursor-pointer focus-visible:ring-2 focus-visible:ring-primary/40"
                  />
                  <span className="text-foreground leading-normal font-medium">
                    Tôi xác nhận đã kiểm tra âm thanh, hiểu rõ quy chế phòng thi và sẵn sàng bước vào bài làm.
                  </span>
                </label>

                {/* Start Button */}
                <Button
                  size="lg"
                  variant="default"
                  disabled={!hasAgreedRules || isPending}
                  onClick={onStart}
                  className="w-full h-12 text-base font-bold shadow-xs gap-2"
                >
                  <IconPlayerPlay size={18} />
                  <span>{isPending ? "Đang vào phòng thi…" : "Bắt đầu làm bài thi"}</span>
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
