"use client"

import * as React from "react"
import Link from "next/link"
import { useParams, useSearchParams } from "next/navigation"
import { BrandLogo } from "@/components/layout/brand-logo"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ExamLobbyBody } from "@/features/exam-engine/components/exam-lobby-body"
import { usePracticeLobby } from "@/features/exam-engine/hooks/use-exam-lobby"
import { LeadInCard } from "@/features/lesson-flow/components/lead-in-card"
import { VocabularyIntro } from "@/features/lesson-flow/components/vocabulary-intro"
import { WarmupExercise } from "@/features/lesson-flow/components/warmup-exercise"
import { usePreLessonQuery } from "@/features/lesson-flow/hooks/use-lesson"
import {
  sanitizeCourseReturnPath,
  saveAttemptReturnToCourse,
} from "@/lib/redirect-utils"
import {
  IconAlertTriangle,
  IconArrowDown,
  IconBook,
  IconChevronLeft,
  IconRefresh,
} from "@tabler/icons-react"

function PracticeLobbyFallback() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6">
      <div className="flex w-full max-w-3xl flex-col gap-5">
        <Skeleton className="h-8 w-64 rounded-md" />
        <Skeleton className="h-96 w-full rounded-lg" />
      </div>
    </div>
  )
}

export default function PracticeLobbyPage() {
  return (
    <React.Suspense fallback={<PracticeLobbyFallback />}>
      <PracticeLobbyInner />
    </React.Suspense>
  )
}

interface PreLessonLocalProgress {
  viewedCardIds: string[]
  warmupAnswers: Record<string, string>
  skipped: boolean
}

const PRE_LESSON_STORAGE_PREFIX = "ielts:pre-lesson:"

function readPreLessonProgress(examId: string): PreLessonLocalProgress {
  if (typeof window === "undefined") {
    return { viewedCardIds: [], warmupAnswers: {}, skipped: false }
  }
  try {
    const raw = window.localStorage.getItem(`${PRE_LESSON_STORAGE_PREFIX}${examId}`)
    if (!raw) return { viewedCardIds: [], warmupAnswers: {}, skipped: false }
    const parsed = JSON.parse(raw) as Partial<PreLessonLocalProgress>
    return {
      viewedCardIds: Array.isArray(parsed.viewedCardIds) ? parsed.viewedCardIds : [],
      warmupAnswers:
        parsed.warmupAnswers && typeof parsed.warmupAnswers === "object"
          ? parsed.warmupAnswers
          : {},
      skipped: Boolean(parsed.skipped),
    }
  } catch {
    return { viewedCardIds: [], warmupAnswers: {}, skipped: false }
  }
}

function writePreLessonProgress(examId: string, progress: PreLessonLocalProgress) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(
      `${PRE_LESSON_STORAGE_PREFIX}${examId}`,
      JSON.stringify(progress)
    )
  } catch {
    // ignore storage errors
  }
}

function PracticeLobbyInner() {
  const params = useParams<{ examId: string }>()
  const searchParams = useSearchParams()
  const rawMode = searchParams.get("mode")
  const initialPracticeMode =
    rawMode === "free" || rawMode === "premium" ? rawMode : undefined
  const returnToCourse = sanitizeCourseReturnPath(
    searchParams.get("returnToCourse")
  )

  const lobby = usePracticeLobby({
    examId: params.examId,
    initialPracticeMode,
    onNavigate: returnToCourse
      ? (url) => {
          const match = url.match(/^\/exam\/([^/?]+)/)
          if (match?.[1]) {
            saveAttemptReturnToCourse(match[1], returnToCourse)
          }
        }
      : undefined,
  })

  React.useEffect(() => {
    if (returnToCourse && lobby.activePracticeAttempt?.id) {
      saveAttemptReturnToCourse(lobby.activePracticeAttempt.id, returnToCourse)
    }
  }, [returnToCourse, lobby.activePracticeAttempt?.id])

  const preLessonQuery = usePreLessonQuery(
    params.examId,
    Boolean(lobby.exam && lobby.exam.kind === "practice")
  )

  const [preProgress, setPreProgress] = React.useState<PreLessonLocalProgress>(() =>
    readPreLessonProgress(params.examId)
  )

  const updatePreProgress = React.useCallback(
    (updater: (prev: PreLessonLocalProgress) => PreLessonLocalProgress) => {
      setPreProgress((prev) => {
        const next = updater(prev)
        writePreLessonProgress(params.examId, next)
        return next
      })
    },
    [params.examId]
  )

  const handleSkipToLobby = () => {
    updatePreProgress((prev) => ({ ...prev, skipped: true }))
    document
      .getElementById("practice-lobby-card")
      ?.scrollIntoView?.({ behavior: "smooth", block: "start" })
  }

  if (lobby.isLoading) {
    return <PracticeLobbyFallback />
  }

  if (lobby.errorMessage || !lobby.exam || !lobby.sectionSummary) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6">
        <Card className="w-full max-w-md border-destructive/40">
          <CardContent className="flex flex-col items-center gap-3 text-center">
            <IconAlertTriangle className="size-8 text-destructive" aria-hidden />
            <h1 className="font-heading text-base font-semibold text-foreground">
              Không thể mở bài luyện tập
            </h1>
            <p className="text-xs text-muted-foreground">
              {lobby.errorMessage ?? "Không có dữ liệu bài thi."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <Button variant="default" size="sm" onClick={lobby.retryLoad}>
                <IconRefresh data-icon="inline-start" aria-hidden />
                <span>Thử lại</span>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link href={returnToCourse ?? "/student/practice"}>
                  {returnToCourse ? "Quay lại bài học" : "Về danh mục luyện tập"}
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const hasPreVocabulary = Boolean(
    preLessonQuery.data?.steps.includes("pre_vocabulary") &&
      preLessonQuery.data.preVocabulary
  )
  const preVocab = preLessonQuery.data?.preVocabulary
  const showLeadInLayout = Boolean(
    lobby.sectionSummary.hasReading || preVocab?.introImageUrl
  )

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-12 max-w-4xl items-center justify-between px-4 sm:px-6">
          <BrandLogo size="sm" href="/student" />
          <Button variant="ghost" size="sm" asChild>
            <Link href={returnToCourse ?? "/student/practice"}>
              <IconChevronLeft data-icon="inline-start" aria-hidden />
              <span>{returnToCourse ? "Quay lại bài học" : "Quay lại luyện tập"}</span>
            </Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center gap-6 p-4 sm:p-6">
        {hasPreVocabulary && preVocab && (
          <Card data-slot="pre-lesson-step1" className="w-full overflow-hidden">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border bg-bg-subtle/60 pb-3">
              <div className="flex items-center gap-2">
                <Badge variant="info">Bước 1 · Khởi động trước khi làm bài</Badge>
                <CardTitle className="font-heading text-sm font-bold text-foreground sm:text-base">
                  {showLeadInLayout
                    ? "Dẫn nhập & Từ vựng trọng tâm"
                    : "Từ vựng trước khi nghe"}
                </CardTitle>
              </div>
              <div className="flex items-center gap-2">
                {preProgress.skipped ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      updatePreProgress((prev) => ({ ...prev, skipped: false }))
                    }
                  >
                    <IconBook data-icon="inline-start" aria-hidden />
                    <span>Mở lại Bước 1</span>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleSkipToLobby}
                  >
                    <span>Bỏ qua, vào làm bài</span>
                    <IconArrowDown data-icon="inline-end" aria-hidden />
                  </Button>
                )}
              </div>
            </CardHeader>

            {!preProgress.skipped && (
              <CardContent className="flex flex-col gap-5 pt-5">
                {showLeadInLayout ? (
                  <LeadInCard
                    introDoc={preVocab.introDoc}
                    introText={preVocab.introText}
                    introImageUrl={preVocab.introImageUrl}
                    richMedia={preVocab.richMedia}
                    cards={preVocab.cards}
                    viewedCardIds={preProgress.viewedCardIds}
                    onCardViewed={(cardId) =>
                      updatePreProgress((prev) =>
                        prev.viewedCardIds.includes(cardId)
                          ? prev
                          : {
                              ...prev,
                              viewedCardIds: [...prev.viewedCardIds, cardId],
                            }
                      )
                    }
                  />
                ) : (
                  <VocabularyIntro
                    introDoc={preVocab.introDoc}
                    introText={preVocab.introText}
                    richMedia={preVocab.richMedia}
                    cards={preVocab.cards}
                    viewedCardIds={preProgress.viewedCardIds}
                    onCardViewed={(cardId) =>
                      updatePreProgress((prev) =>
                        prev.viewedCardIds.includes(cardId)
                          ? prev
                          : {
                              ...prev,
                              viewedCardIds: [...prev.viewedCardIds, cardId],
                            }
                      )
                    }
                  />
                )}

                {preVocab.warmupGroups.length > 0 && (
                  <WarmupExercise
                    examId={params.examId}
                    groups={preVocab.warmupGroups}
                    richMedia={preVocab.richMedia}
                    answers={preProgress.warmupAnswers}
                    onAnswersChange={(nextAnswers) =>
                      updatePreProgress((prev) => ({
                        ...prev,
                        warmupAnswers: nextAnswers,
                      }))
                    }
                  />
                )}
              </CardContent>
            )}
          </Card>
        )}

        <Card
          id="practice-lobby-card"
          padding="none"
          className="w-full overflow-hidden"
        >
          <ExamLobbyBody
            variant="page"
            mode="practice"
            exam={lobby.exam}
            sectionSummary={lobby.sectionSummary}
            soundCheck={lobby.soundCheck}
            isPending={lobby.isPending}
            onStart={() => void lobby.handleStart()}
            backHref={returnToCourse ?? "/student/practice"}
            backLabel={returnToCourse ? "Quay lại bài học" : "Để sau"}
            practiceState={{
              practiceMode: lobby.practiceMode,
              onPracticeModeChange: (mode) => {
                lobby.clearPremiumBlocked()
                lobby.setPracticeMode(mode)
              },
              timerMode: lobby.timerMode,
              onTimerModeChange: lobby.setTimerMode,
              customDurationMinutes: lobby.customDurationMinutes,
              onCustomDurationMinutesChange: lobby.setCustomDurationMinutes,
              premiumBlockedMessage: lobby.premiumBlockedMessage,
              onSwitchToFree: () => {
                lobby.clearPremiumBlocked()
                lobby.setPracticeMode("free")
              },
              activePracticeAttempt: lobby.activePracticeAttempt,
              conflictingAssignmentAttempt: lobby.conflictingAssignmentAttempt,
            }}
          />
        </Card>
      </main>
    </div>
  )
}
