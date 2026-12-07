"use client"

import * as React from "react"
import { IconCheck, IconCircleCheck, IconCircleX } from "@tabler/icons-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { GroupRenderer } from "@/features/exam-engine/components/group-renderer"
import type { BlankAnswers } from "@/features/exam-engine/lib/exam-flow"
import { useCheckAttemptLessonMutation } from "@/features/lesson-flow/hooks/use-lesson"
import { RichDocView } from "@/features/rich-text/render"
import { formatApiError } from "@/lib/api/error-messages"
import type {
  CandidatePostVocabulary,
  LessonCheckResultItem,
  LessonLastCheckDto,
} from "@/lib/api/types"
import { ImageMatchingGrid } from "./image-matching-grid"
import { SummaryWritingPanel } from "./summary-writing-panel"

const EMPTY_FLAGGED: Record<string, true> = {}

export interface PostVocabularyStepProps {
  attemptId: string
  postVocabulary: CandidatePostVocabulary
  richMedia?: Record<string, string>
  answers: Record<string, string>
  lastCheck?: LessonLastCheckDto
  summaryText: string
  summaryUsedCardIds: string[]
  readOnly?: boolean
  isCompleted?: boolean
  onAnswerChange: (key: string, value: string) => void
  onSummaryTextChange: (text: string) => void
  onSummaryUsedCardIdsChange: (cardIds: string[]) => void
  onCompleteStep: () => void
}

export function PostVocabularyStep({
  attemptId,
  postVocabulary,
  richMedia,
  answers,
  lastCheck,
  summaryText,
  summaryUsedCardIds,
  readOnly = false,
  isCompleted = false,
  onAnswerChange,
  onSummaryTextChange,
  onSummaryUsedCardIdsChange,
  onCompleteStep,
}: PostVocabularyStepProps) {
  const [resultsByKey, setResultsByKey] = React.useState<
    Record<string, LessonCheckResultItem> | undefined
  >(undefined)
  const [scoreSummary, setScoreSummary] = React.useState<{
    correct: number
    total: number
  } | null>(
    lastCheck ? { correct: lastCheck.correct, total: lastCheck.total } : null
  )

  const checkMutation = useCheckAttemptLessonMutation(attemptId)

  const allObjectiveGroups = React.useMemo(
    () => [
      ...(postVocabulary.miniReading?.questionGroups ?? []),
      ...(postVocabulary.exerciseGroups ?? []),
    ],
    [postVocabulary.miniReading, postVocabulary.exerciseGroups]
  )

  const hasObjectiveItems =
    (postVocabulary.imageMatching?.items.length ?? 0) > 0 ||
    allObjectiveGroups.length > 0

  const groupBlankAnswers: BlankAnswers = React.useMemo(() => {
    const out: BlankAnswers = {}
    for (const [key, value] of Object.entries(answers)) {
      if (key.startsWith("q:")) {
        const qId = key.slice(2)
        out[qId] = { value, updatedAt: 0, dirty: false }
      }
    }
    return out
  }, [answers])

  const handleCheckExercises = async () => {
    if (readOnly) return
    try {
      const payloadAnswers: Record<string, string> = {}
      for (const item of postVocabulary.imageMatching?.items ?? []) {
        const key = `img:${item.id}`
        payloadAnswers[key] = answers[key] ?? ""
      }
      for (const group of allObjectiveGroups) {
        for (const q of group.questions) {
          const key = `q:${q.id}`
          payloadAnswers[key] = answers[key] ?? ""
        }
      }

      const res = await checkMutation.mutateAsync({
        step: "post_vocabulary",
        answers: payloadAnswers,
      })
      const map: Record<string, LessonCheckResultItem> = {}
      for (const item of res.results) {
        map[item.key] = item
      }
      setResultsByKey(map)
      setScoreSummary({ correct: res.correct, total: res.total })
    } catch (err) {
      toast.error(
        formatApiError(
          err,
          "Mất kết nối, đáp án đã được lưu tạm trên thiết bị."
        )
      )
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="font-heading text-lg font-bold text-foreground">
            Ôn tập &amp; vận dụng từ vựng
          </h2>
          <p className="text-xs text-muted-foreground">
            Hoàn thành các bài tập củng cố và vận dụng từ vựng đã học.
          </p>
        </div>

        {!readOnly && !postVocabulary.summaryWriting && (
          <Button
            type="button"
            variant={isCompleted ? "secondary" : "default"}
            size="sm"
            onClick={onCompleteStep}
          >
            <IconCheck data-icon="inline-start" aria-hidden />
            <span>
              {isCompleted ? "Đã hoàn thành bước" : "Đánh dấu hoàn thành"}
            </span>
          </Button>
        )}
      </div>

      {postVocabulary.imageMatching &&
        postVocabulary.imageMatching.items.length > 0 && (
          <section className="flex flex-col gap-3">
            <h3 className="font-heading text-sm font-semibold text-foreground">
              Ghép từ với hình ảnh
            </h3>
            <ImageMatchingGrid
              items={postVocabulary.imageMatching.items}
              showWordBank={postVocabulary.imageMatching.showWordBank}
              wordBank={postVocabulary.imageMatching.wordBank}
              answers={answers}
              resultsByKey={resultsByKey}
              disabled={readOnly}
              onAnswerChange={onAnswerChange}
            />
          </section>
        )}

      {postVocabulary.miniReading && (
        <section className="flex flex-col gap-4 rounded-lg border border-border bg-bg-subtle p-4">
          <h3 className="font-heading text-sm font-semibold text-foreground">
            Bài đọc ngắn củng cố từ vựng
          </h3>
          {postVocabulary.miniReading.passageDoc &&
          Array.isArray(postVocabulary.miniReading.passageDoc.content) &&
          postVocabulary.miniReading.passageDoc.content.length > 0 ? (
            <div className="rounded-md border border-border bg-surface p-4">
              <RichDocView
                doc={postVocabulary.miniReading.passageDoc}
                richMedia={richMedia}
              />
            </div>
          ) : (
            postVocabulary.miniReading.passageText && (
              <div className="rounded-md border border-border bg-surface p-4 text-sm leading-relaxed whitespace-pre-line text-foreground">
                {postVocabulary.miniReading.passageText}
              </div>
            )
          )}

          <div className="flex flex-col gap-4">
            {postVocabulary.miniReading.questionGroups.map((group) => (
              <GroupRenderer
                key={group.id}
                group={group}
                answers={groupBlankAnswers}
                flagged={EMPTY_FLAGGED}
                onAnswer={(qId, val) => onAnswerChange(`q:${qId}`, val)}
                onToggleFlag={() => {}}
                richMedia={richMedia}
              />
            ))}
          </div>
        </section>
      )}

      {postVocabulary.exerciseGroups &&
        postVocabulary.exerciseGroups.length > 0 && (
          <section className="flex flex-col gap-4">
            <h3 className="font-heading text-sm font-semibold text-foreground">
              Bài tập vận dụng
            </h3>
            {postVocabulary.exerciseGroups.map((group) => (
              <GroupRenderer
                key={group.id}
                group={group}
                answers={groupBlankAnswers}
                flagged={EMPTY_FLAGGED}
                onAnswer={(qId, val) => onAnswerChange(`q:${qId}`, val)}
                onToggleFlag={() => {}}
                richMedia={richMedia}
              />
            ))}
          </section>
        )}

      {hasObjectiveItems && (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-bg-subtle p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-foreground">
                Kiểm tra bài tập ôn tập
              </span>
              {scoreSummary && (
                <Badge
                  variant={
                    scoreSummary.correct === scoreSummary.total
                      ? "success"
                      : "info"
                  }
                  className="font-mono tabular-nums"
                >
                  {scoreSummary.correct}/{scoreSummary.total} đúng
                </Badge>
              )}
            </div>

            {!readOnly && (
              <Button
                type="button"
                variant="default"
                size="sm"
                disabled={checkMutation.isPending}
                onClick={() => void handleCheckExercises()}
              >
                {checkMutation.isPending ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <IconCheck data-icon="inline-start" aria-hidden />
                )}
                <span>Kiểm tra</span>
              </Button>
            )}
          </div>

          {resultsByKey && allObjectiveGroups.length > 0 && (
            <div className="flex flex-col gap-1.5 border-t border-border pt-2.5">
              {allObjectiveGroups.flatMap((g) =>
                g.questions.map((q) => {
                  const res = resultsByKey[`q:${q.id}`]
                  if (!res) return null
                  return (
                    <div
                      key={q.id}
                      className="flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <span className="flex items-center gap-1.5 font-medium">
                        {res.isCorrect ? (
                          <IconCircleCheck
                            size={15}
                            className="text-[var(--status-success)]"
                            aria-hidden
                          />
                        ) : (
                          <IconCircleX
                            size={15}
                            className="text-[var(--status-error)]"
                            aria-hidden
                          />
                        )}
                        <span>Câu {q.questionNumber}</span>
                      </span>
                      {!res.isCorrect && res.acceptedAnswers.length > 0 && (
                        <span className="text-muted-foreground">
                          Đáp án:{" "}
                          <strong className="text-[var(--status-success-foreground)]">
                            {res.acceptedAnswers.join(" / ")}
                          </strong>
                        </span>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          )}
        </div>
      )}

      {postVocabulary.summaryWriting && (
        <SummaryWritingPanel
          task={postVocabulary.summaryWriting}
          cards={postVocabulary.cards}
          richMedia={richMedia}
          summaryText={summaryText}
          usedCardIds={summaryUsedCardIds}
          disabled={readOnly}
          isCompleted={isCompleted}
          onSummaryTextChange={onSummaryTextChange}
          onUsedCardIdsChange={onSummaryUsedCardIdsChange}
          onComplete={onCompleteStep}
        />
      )}
    </div>
  )
}
