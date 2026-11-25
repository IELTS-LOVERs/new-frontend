"use client"

import * as React from "react"
import Link from "next/link"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  IconAlertTriangle,
  IconBook,
  IconChevronLeft,
  IconCircleCheck,
  IconClockHour4,
  IconCrown,
  IconHeadphones,
  IconInfoCircle,
  IconPlayerPause,
  IconPlayerPlay,
  IconRefresh,
  IconVolume,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { useQuery } from "@tanstack/react-query"
import { BrandLogo } from "@/components/layout/brand-logo"
import { useMyAttemptsQuery, useStartAttemptMutation } from "@/hooks/use-attempts"
import { SOUND_CHECK_AUDIO_URL } from "@/features/exam-engine/lib/sound-check"
import { getExamDetailApi, type MyAttemptItem } from "@/lib/api/attempts"
import { ApiError } from "@/lib/api/client"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import type { CandidateExam } from "@/lib/api/types"

function isUnexpiredInProgress(attempt: MyAttemptItem): boolean {
  if (attempt.status !== "in_progress") return false
  const expiresMs = new Date(attempt.expiresAt).getTime()
  return Number.isFinite(expiresMs) && expiresMs > Date.now()
}

export default function PracticeLobbyPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen flex-col items-center justify-center p-6 bg-muted/20">
          <div className="w-full max-w-2xl space-y-6">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-80 w-full" />
          </div>
        </div>
      }
    >
      <PracticeLobbyInner />
    </React.Suspense>
  )
}

function PracticeLobbyInner() {
  const params = useParams<{ examId: string }>()
  const searchParams = useSearchParams()
  const rawMode = searchParams.get("mode")
  const practiceMode: "free" | "premium" | undefined =
    ENABLE_PREMIUM_TIERS && (rawMode === "free" || rawMode === "premium")
      ? rawMode
      : undefined
  const examId = params.examId
  const router = useRouter()

  const startAttemptMutation = useStartAttemptMutation()
  const [premiumBlockedMessage, setPremiumBlockedMessage] = React.useState<string | null>(null)

  const examQuery = useQuery({
    queryKey: ["exams", "detail", examId] as const,
    queryFn: () => getExamDetailApi(examId),
    enabled: !!examId,
    staleTime: 60_000,
    retry: 0,
  })
  const myAttemptsQuery = useMyAttemptsQuery(
    { status: "in_progress", examId, limit: 5 },
    !!examId
  )

  const activeAttempts = (myAttemptsQuery.data?.items ?? []).filter(isUnexpiredInProgress)
  const activePracticeAttempt = activeAttempts.find((a) => !a.assignmentId) ?? null
  const conflictingAssignmentAttempt = activeAttempts.find((a) => Boolean(a.assignmentId)) ?? null

  const exam = examQuery.data ?? null
  const isLoading = examQuery.isLoading
  const loadError = examQuery.error
    ? examQuery.error instanceof ApiError
      ? examQuery.error.message
      : "Không tải được thông tin bài luyện tập."
    : null

  const handleStartPractice = async () => {
    if (!exam) return
    setPremiumBlockedMessage(null)
    try {
      const result = await startAttemptMutation.mutateAsync({
        examId: exam.id,
        practiceMode,
      })
      router.replace(`/exam/${result.attemptId}`)
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "PREMIUM_REQUIRED") {
          setPremiumBlockedMessage(err.message)
          return
        }
        toast.error("Không thể bắt đầu bài luyện tập", { description: err.message })
      } else {
        toast.error("Không thể bắt đầu bài luyện tập")
      }
    }
  }

  if (premiumBlockedMessage) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-6 bg-muted/20">
        <Card className="w-full max-w-md border-amber-500/40 bg-card shadow-sm">
          <CardContent className="p-6 text-center space-y-4">
            <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-400">
              <IconCrown size={24} />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-heading font-bold text-base text-foreground">
                Nội dung dành cho tài khoản Premium
              </h1>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {premiumBlockedMessage}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1">
              <Button variant="outline" size="sm" asChild className="w-full sm:w-auto">
                <Link href="/student/practice">Về danh mục luyện tập</Link>
              </Button>
              {practiceMode === "premium" && !exam?.isPremium && (
                <Button size="sm" asChild className="w-full sm:w-auto">
                  <Link href={`/exam/start/practice/${examId}?mode=free`}>
                    Chuyển sang Luyện đề FREE
                  </Link>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    )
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

  if (loadError || !exam) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-6 bg-muted/20">
        <Card className="w-full max-w-md border-destructive/40">
          <CardContent className="p-6 text-center space-y-3">
            <IconAlertTriangle size={32} className="mx-auto text-destructive" />
            <h1 className="font-heading font-semibold text-base">Không thể mở bài luyện tập</h1>
            <p className="text-xs text-muted-foreground">{loadError ?? "Không có dữ liệu bài thi."}</p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <Button
                variant="default"
                size="sm"
                onClick={() => void examQuery.refetch()}
                className="gap-1.5"
              >
                <IconRefresh size={14} />
                <span>Thử lại</span>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link href="/student/practice">Về danh mục luyện tập</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <PracticeLobbyUI
      exam={exam}
      practiceMode={practiceMode}
      isPending={startAttemptMutation.isPending}
      activePracticeAttempt={activePracticeAttempt}
      conflictingAssignmentAttempt={conflictingAssignmentAttempt}
      onStart={handleStartPractice}
    />
  )
}

function PracticeLobbyUI({
  exam,
  practiceMode,
  isPending,
  activePracticeAttempt,
  conflictingAssignmentAttempt,
  onStart,
}: {
  exam: CandidateExam
  practiceMode?: "free" | "premium"
  isPending: boolean
  activePracticeAttempt: MyAttemptItem | null
  conflictingAssignmentAttempt: MyAttemptItem | null
  onStart: () => void
}) {
  const [isPlayingAudio, setIsPlayingAudio] = React.useState(false)
  const audioRef = React.useRef<HTMLAudioElement | null>(null)

  const hasListening = exam.sections.some((s) => s.skill === "listening")
  const hasReading = exam.sections.some((s) => s.skill === "reading")
  const hasWriting = exam.sections.some((s) => s.skill === "writing")
  const skillsList: string[] = []
  if (hasListening) skillsList.push("Listening")
  if (hasReading) skillsList.push("Reading")
  if (hasWriting) skillsList.push("Writing")
  const skillLabel = skillsList.length > 0 ? skillsList.join(" · ") : "Tổng hợp"
  const totalQuestions = exam.sections.reduce(
    (acc, s) =>
      acc + (s.questionGroups ?? []).reduce((gAcc, g) => gAcc + (g.questions?.length ?? 0), 0),
    0
  )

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
        .then(() => setIsPlayingAudio(true))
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

  return (
    <div className="min-h-screen bg-muted/20 flex flex-col">
      {/* Top bar */}
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4 sm:px-6">
          <BrandLogo size="sm" href="/student" />
          <Button variant="ghost" size="sm" asChild className="gap-1.5 text-xs text-muted-foreground">
            <Link href="/student/practice">
              <IconChevronLeft size={14} />
              <span>Quay lại luyện tập</span>
            </Link>
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <Card className="w-full max-w-2xl border-border bg-card shadow-sm">
          <CardHeader className="flex-col items-stretch space-y-2 border-b border-border/50 pb-5">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge
                variant="outline"
                className="text-xs font-semibold bg-primary/10 text-primary border-primary/20"
              >
                Luyện tập tự do
              </Badge>
              {ENABLE_PREMIUM_TIERS && practiceMode && (
                <Badge
                  variant={practiceMode === "premium" ? "default" : "neutral"}
                  className="text-xs font-semibold gap-1"
                >
                  {practiceMode === "premium" && <IconCrown size={12} />}
                  {practiceMode === "premium" ? "Chế độ Premium" : "Chế độ FREE"}
                </Badge>
              )}
              {exam.curriculum?.collectionName && (
                <span className="text-xs text-muted-foreground">
                  {exam.curriculum.collectionName}
                  {exam.curriculum.testNumber ? ` • Test ${exam.curriculum.testNumber}` : ""}
                </span>
              )}
            </div>
            <CardTitle className="font-heading text-xl sm:text-2xl font-bold">
              {exam.title}
            </CardTitle>
            {exam.description && (
              <CardDescription className="text-xs sm:text-sm">
                {exam.description}
              </CardDescription>
            )}
          </CardHeader>

          <CardContent className="space-y-6 pt-6">
            {/* Quick Specs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-lg border border-border bg-muted/30 flex items-center gap-2.5">
                <div className="p-2 rounded-md bg-primary/10 text-primary">
                  <IconClockHour4 size={16} />
                </div>
                <div>
                  <div className="text-[11px] text-muted-foreground">Thời gian</div>
                  <div className="text-sm font-semibold">{exam.durationMinutes} phút</div>
                </div>
              </div>

              <div className="p-3.5 rounded-lg border border-border bg-muted/30 flex items-center gap-2.5">
                <div className="p-2 rounded-md bg-primary/10 text-primary">
                  {hasListening ? <IconHeadphones size={16} /> : <IconBook size={16} />}
                </div>
                <div>
                  <div className="text-[11px] text-muted-foreground">Kỹ năng</div>
                  <div className="text-sm font-semibold capitalize">
                    {skillLabel}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-lg border border-border bg-muted/30 col-span-2 sm:col-span-1 flex items-center gap-2.5">
                <div className="p-2 rounded-md bg-primary/10 text-primary">
                  <IconCircleCheck size={16} />
                </div>
                <div>
                  <div className="text-[11px] text-muted-foreground">{hasWriting ? "Số bài viết" : "Số câu hỏi"}</div>
                  <div className="text-sm font-semibold">
                    {hasWriting ? `${totalQuestions || 1} bài` : `${totalQuestions} câu`}
                  </div>
                </div>
              </div>
            </div>

            {/* Audio Check for Listening */}
            {hasListening && (
              <div className="p-4 rounded-xl border border-sky-500/30 bg-sky-500/5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sky-700 dark:text-sky-300 font-medium text-xs">
                    <IconVolume size={16} />
                    <span>Kiểm tra âm thanh tai nghe</span>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant={isPlayingAudio ? "destructive" : "outline"}
                    onClick={toggleSoundCheck}
                    className="gap-1.5 text-xs h-8"
                  >
                    {isPlayingAudio ? <IconPlayerPause size={14} /> : <IconPlayerPlay size={14} />}
                    <span>{isPlayingAudio ? "Dừng thử" : "Nghe thử"}</span>
                  </Button>
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Đeo tai nghe và điều chỉnh âm lượng để đảm bảo bạn có thể nghe rõ ràng nội dung bài thi.
                </p>
              </div>
            )}

            {/* Information Notice */}
            <div className="p-4 rounded-xl border border-border/80 bg-muted/20 text-xs text-muted-foreground space-y-1.5">
              <p className="flex items-center gap-1.5 font-semibold text-foreground">
                <IconInfoCircle size={15} className="shrink-0 text-primary" aria-hidden />
                <span>Lưu ý khi luyện tập:</span>
              </p>
              <ul className="list-disc pl-4 space-y-1 text-[11px]">
                <li>Bài luyện tập không áp dụng giám sát chống gian lận (Anti-cheat).</li>
                <li>Bạn có thể làm bài ở chế độ cửa sổ thông thường, không ép buộc toàn màn hình.</li>
                {hasWriting ? (
                  <>
                    <li>Bài Writing được giáo viên chấm và nhận xét sau khi bạn nộp bài.</li>
                    <li>Sau khi nộp, bạn có thể xem lại đề bài và bài viết của mình.</li>
                  </>
                ) : (
                  <li>Sau khi nộp bài, bạn sẽ xem ngay đáp án giải thích chi tiết và danh sách từ vựng.</li>
                )}
              </ul>
            </div>

            {activePracticeAttempt && (
              <div className="flex flex-col gap-2 rounded-xl border border-primary/30 bg-primary/5 p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-0.5">
                  <p className="font-semibold text-foreground">
                    Bạn đang có bài luyện tập chưa nộp
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Tiếp tục phiên làm bài đang mở để không mất câu trả lời đã lưu.
                  </p>
                </div>
                <Button size="sm" variant="outline" asChild className="shrink-0">
                  <Link href={`/exam/${activePracticeAttempt.id}`}>Mở lại bài làm</Link>
                </Button>
              </div>
            )}

            {!activePracticeAttempt && conflictingAssignmentAttempt && (
              <div className="flex flex-col gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-0.5">
                  <p className="font-semibold text-amber-700 dark:text-amber-300">
                    Đang có bài tập được giao chưa nộp cho đề này
                  </p>
                  <p className="text-[11px] text-foreground/80">
                    Hãy hoàn thành hoặc nộp bài tập được giao trước khi bắt đầu luyện tập tự do.
                  </p>
                </div>
                <Button size="sm" variant="outline" asChild className="shrink-0">
                  <Link href={`/exam/${conflictingAssignmentAttempt.id}`}>
                    Tiếp tục bài tập được giao
                  </Link>
                </Button>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <Button variant="ghost" asChild size="default" className="text-xs">
                <Link href="/student/practice">Để sau</Link>
              </Button>
              {activePracticeAttempt ? (
                <Button
                  asChild
                  size="default"
                  variant="default"
                  className="gap-2 font-semibold text-xs px-6"
                >
                  <Link href={`/exam/${activePracticeAttempt.id}`}>
                    <IconPlayerPlay size={16} />
                    <span>Tiếp tục luyện tập</span>
                  </Link>
                </Button>
              ) : (
                <Button
                  size="default"
                  variant="default"
                  onClick={onStart}
                  disabled={isPending || Boolean(conflictingAssignmentAttempt)}
                  className="gap-2 font-semibold text-xs px-6"
                >
                  <IconPlayerPlay size={16} />
                  <span>{isPending ? "Đang chuẩn bị..." : "Bắt đầu luyện tập"}</span>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
