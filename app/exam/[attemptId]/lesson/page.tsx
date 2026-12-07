"use client"

import * as React from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { parseAsString, useQueryState } from "nuqs"
import { IconBook, IconEyeOff } from "@tabler/icons-react"
import { QueryError } from "@/components/shared/query-states"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { DictationStep } from "@/features/lesson-flow/components/dictation-step"
import { LessonShell } from "@/features/lesson-flow/components/lesson-shell"
import { PostVocabularyStep } from "@/features/lesson-flow/components/post-vocabulary-step"
import { ResourcesStep } from "@/features/lesson-flow/components/resources-step"
import { useAttemptLessonQuery } from "@/features/lesson-flow/hooks/use-lesson"
import { useLessonProgress } from "@/features/lesson-flow/hooks/use-lesson-progress"
import type { LessonStepKey } from "@/features/lesson-flow/lib/lesson-steps"
import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"
import { useAuthStore } from "@/stores/auth.store"

function LessonPageSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      <div className="h-14 border-b border-border bg-surface" />
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="flex flex-col gap-5 rounded-xl border border-border bg-surface p-6">
          <Skeleton className="h-6 w-48" />
          <div className="flex gap-2">
            <Skeleton className="h-8 w-36" />
            <Skeleton className="h-8 w-36" />
            <Skeleton className="h-8 w-36" />
          </div>
          <Skeleton className="h-80 w-full rounded-lg" />
        </div>
      </div>
    </div>
  )
}

export default function AttemptLessonPage() {
  return (
    <React.Suspense fallback={<LessonPageSkeleton />}>
      <AttemptLessonInner />
    </React.Suspense>
  )
}

function AttemptLessonInner() {
  const params = useParams<{ attemptId: string }>()
  const attemptId = params.attemptId
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  const readOnly = Boolean(user && user.role !== "student")

  const [stepParam, setStepParam] = useQueryState(
    "step",
    parseAsString.withDefault("")
  )

  const lessonQuery = useAttemptLessonQuery(attemptId)
  const data = lessonQuery.data

  React.useEffect(() => {
    if (
      lessonQuery.error instanceof ApiError &&
      lessonQuery.error.code === "EXAM_NOT_SUBMITTED"
    ) {
      router.replace(`/exam/${attemptId}`)
    }
  }, [lessonQuery.error, attemptId, router])

  const progress = useLessonProgress({
    attemptId,
    serverProgress: data?.progress,
    readOnly,
  })

  if (lessonQuery.isLoading) {
    return <LessonPageSkeleton />
  }

  if (lessonQuery.error) {
    if (
      lessonQuery.error instanceof ApiError &&
      lessonQuery.error.code === "SCORE_HIDDEN"
    ) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-background p-6">
          <div className="w-full max-w-lg rounded-xl border border-border bg-surface p-6 shadow-[var(--elevation-card)]">
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <IconEyeOff aria-hidden />
                </EmptyMedia>
                <EmptyTitle>
                  Bài học sẽ mở khi giáo viên công bố kết quả
                </EmptyTitle>
                <EmptyDescription>
                  Giáo viên hiện đang ẩn điểm số và đáp án cho bài làm này. Bạn
                  vẫn có thể xem lại câu trả lời đã nhập ở trang kết quả.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/student/results/${attemptId}`}>
                    Về trang kết quả
                  </Link>
                </Button>
              </EmptyContent>
            </Empty>
          </div>
        </div>
      )
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="w-full max-w-lg">
          <QueryError
            error={lessonQuery.error}
            fallbackMessage={formatApiError(
              lessonQuery.error,
              "Không tải được nội dung bài học."
            )}
            onRetry={() => void lessonQuery.refetch()}
          />
        </div>
      </div>
    )
  }

  if (!data) {
    return <LessonPageSkeleton />
  }

  const availablePostSteps = data.steps.filter(
    (s): s is LessonStepKey => s !== "pre_vocabulary" && s !== "attempt"
  )

  if (availablePostSteps.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="w-full max-w-lg rounded-xl border border-border bg-surface p-6 shadow-[var(--elevation-card)]">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <IconBook aria-hidden />
              </EmptyMedia>
              <EmptyTitle>Chưa có bước học sau khi nộp</EmptyTitle>
              <EmptyDescription>
                Bài luyện tập này không có nội dung luyện tập bổ sung sau khi
                nộp bài.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button asChild variant="outline" size="sm">
                <Link href={`/student/results/${attemptId}`}>
                  Xem kết quả bài làm
                </Link>
              </Button>
            </EmptyContent>
          </Empty>
        </div>
      </div>
    )
  }

  const activeStep: LessonStepKey = availablePostSteps.includes(
    stepParam as LessonStepKey
  )
    ? (stepParam as LessonStepKey)
    : availablePostSteps.includes(data.currentStep)
      ? data.currentStep
      : availablePostSteps[0]

  const handleSelectStep = (nextStep: LessonStepKey) => {
    void setStepParam(nextStep)
    progress.setCurrentStep(nextStep)
  }

  const handleCompleteCurrentStep = async (step: LessonStepKey) => {
    await progress.markStepCompleted(step)
    const idx = availablePostSteps.indexOf(step)
    const nextStep =
      idx >= 0 && idx < availablePostSteps.length - 1
        ? availablePostSteps[idx + 1]
        : null
    if (nextStep) {
      handleSelectStep(nextStep)
    }
  }

  return (
    <LessonShell
      attemptId={attemptId}
      steps={data.steps}
      currentStep={activeStep}
      completedSteps={progress.completedSteps}
      syncStatus={progress.syncStatus}
      readOnly={readOnly}
      onSelectStep={handleSelectStep}
    >
      {activeStep === "dictation" && data.dictation && (
        <DictationStep
          attemptId={attemptId}
          audio={data.audio}
          segments={data.dictation.segments}
          answers={progress.dictationAnswers}
          lastCheck={data.progress.dictation.lastCheck}
          readOnly={readOnly}
          isCompleted={progress.completedSteps.includes("dictation")}
          onAnswerChange={progress.setDictationAnswer}
          onResetAnswers={progress.resetDictationAnswers}
          onCompleteStep={() => void handleCompleteCurrentStep("dictation")}
        />
      )}

      {activeStep === "resources" && (
        <ResourcesStep
          attemptId={attemptId}
          resources={data.resources}
          resourcesLocked={data.resourcesLocked}
          richMedia={data.richMedia}
          readOnly={readOnly}
          isCompleted={progress.completedSteps.includes("resources")}
          onCompleteStep={() => void handleCompleteCurrentStep("resources")}
        />
      )}

      {activeStep === "post_vocabulary" && data.postVocabulary && (
        <PostVocabularyStep
          attemptId={attemptId}
          postVocabulary={data.postVocabulary}
          richMedia={data.richMedia}
          answers={progress.postVocabularyAnswers}
          lastCheck={data.progress.postVocabulary.lastCheck}
          summaryText={progress.summaryText}
          summaryUsedCardIds={progress.summaryUsedCardIds}
          readOnly={readOnly}
          isCompleted={progress.completedSteps.includes("post_vocabulary")}
          onAnswerChange={progress.setPostVocabularyAnswer}
          onSummaryTextChange={progress.setSummaryText}
          onSummaryUsedCardIdsChange={progress.setSummaryUsedCardIds}
          onCompleteStep={() =>
            void handleCompleteCurrentStep("post_vocabulary")
          }
        />
      )}
    </LessonShell>
  )
}
