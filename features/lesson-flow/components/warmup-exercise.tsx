"use client"

import * as React from "react"
import { IconCheck, IconCircleCheck, IconCircleX, IconRotateClockwise } from "@tabler/icons-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { GroupRenderer } from "@/features/exam-engine/components/group-renderer"
import type { BlankAnswers } from "@/features/exam-engine/lib/exam-flow"
import { useCheckWarmupMutation } from "@/features/lesson-flow/hooks/use-lesson"
import { formatApiError } from "@/lib/api/error-messages"
import type {
  CandidateQuestionGroup,
  CheckWarmupLessonResponse,
  WarmupCheckResultItem,
} from "@/lib/api/types"

const EMPTY_FLAGGED: Record<string, true> = {}

export interface WarmupExerciseProps {
  examId: string
  groups: CandidateQuestionGroup[]
  richMedia?: Record<string, string>
  answers?: Record<string, string>
  onAnswersChange?: (next: Record<string, string>) => void
}

export function WarmupExercise({
  examId,
  groups,
  richMedia,
  answers: propAnswers,
  onAnswersChange,
}: WarmupExerciseProps) {
  const [internalAnswers, setInternalAnswers] = React.useState<
    Record<string, string>
  >({})
  const answers = propAnswers ?? internalAnswers
  const [checkResult, setCheckResult] =
    React.useState<CheckWarmupLessonResponse | null>(null)

  const checkMutation = useCheckWarmupMutation(examId)

  const questionIds = React.useMemo(
    () => groups.flatMap((g) => g.questions.map((q) => q.id)),
    [groups]
  )

  const blankAnswers: BlankAnswers = React.useMemo(() => {
    const out: BlankAnswers = {}
    for (const [qId, value] of Object.entries(answers)) {
      out[qId] = { value, updatedAt: 0, dirty: false }
    }
    return out
  }, [answers])

  const resultByQuestionId = React.useMemo(() => {
    const map = new Map<string, WarmupCheckResultItem>()
    for (const r of checkResult?.results ?? []) {
      map.set(r.questionId, r)
    }
    return map
  }, [checkResult])

  const handleAnswer = (questionId: string, value: string) => {
    const next = { ...answers, [questionId]: value }
    if (!propAnswers) setInternalAnswers(next)
    onAnswersChange?.(next)
  }

  const handleCheck = async () => {
    try {
      const res = await checkMutation.mutateAsync({
        answers: questionIds.map((questionId) => ({
          questionId,
          value: answers[questionId] ?? "",
        })),
      })
      setCheckResult(res)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể kiểm tra bài khởi động."))
    }
  }

  const handleReset = () => {
    if (!propAnswers) setInternalAnswers({})
    onAnswersChange?.({})
    setCheckResult(null)
  }

  if (groups.length === 0) return null

  return (
    <section
      data-slot="warmup-exercise"
      className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-heading text-sm font-semibold text-foreground">
            Bài tập làm quen nhanh (Warm-up)
          </h2>
          <p className="text-xs text-muted-foreground">
            Khởi động nhẹ với từ vựng vừa học trước khi bắt đầu tính giờ.
          </p>
        </div>
        {checkResult && (
          <Badge
            variant={
              checkResult.correct === checkResult.total ? "success" : "info"
            }
            className="font-mono tabular-nums"
          >
            {checkResult.correct}/{checkResult.total} đúng
          </Badge>
        )}
      </div>

      <div className="flex flex-col gap-5">
        {groups.map((group) => (
          <GroupRenderer
            key={group.id}
            group={group}
            answers={blankAnswers}
            flagged={EMPTY_FLAGGED}
            onAnswer={handleAnswer}
            onToggleFlag={() => {}}
            richMedia={richMedia}
          />
        ))}
      </div>

      {checkResult && (
        <div className="flex flex-col gap-2 rounded-md border border-border bg-bg-subtle p-3">
          <p className="text-xs font-semibold text-foreground">
            Kết quả từng câu
          </p>
          <div className="flex flex-col gap-1.5">
            {groups.flatMap((g) =>
              g.questions.map((q) => {
                const res = resultByQuestionId.get(q.id)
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
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        {checkResult && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleReset}
          >
            <IconRotateClockwise data-icon="inline-start" aria-hidden />
            <span>Làm lại</span>
          </Button>
        )}
        <Button
          type="button"
          variant="default"
          size="sm"
          disabled={checkMutation.isPending}
          onClick={() => void handleCheck()}
        >
          {checkMutation.isPending ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <IconCheck data-icon="inline-start" aria-hidden />
          )}
          <span>Kiểm tra</span>
        </Button>
      </div>
    </section>
  )
}
