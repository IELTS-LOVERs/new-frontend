"use client"

import * as React from "react"
import { IconWand } from "@tabler/icons-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { BandUpRewriteList } from "@/features/ai-feedback/band-up-rewrite-list"
import {
  useAiWritingFeedbackQuery,
  useRequestAiWritingFeedbackMutation,
} from "@/features/ai-feedback/use-ai-writing-feedback"
import { WritingErrorOverlay } from "@/features/ai-feedback/writing-error-overlay"
import { WritingFeedbackCard } from "@/features/ai-feedback/writing-feedback-card"
import { useImportAiSuggestionsMutation } from "@/features/writing-revision/hooks/use-revision"
import { normalizeEssayText } from "@/features/writing-revision/lib/essay-text"
import { formatApiError } from "@/lib/api/error-messages"
import type { AiWritingFeedbackSummary } from "@/lib/api/types"

export interface AiSuggestionsTabProps {
  attemptId: string
  activeTask: 1 | 2
  studentContent: string
  initialAiFeedback?: AiWritingFeedbackSummary | null
  readOnly?: boolean
}

export function AiSuggestionsTab({
  attemptId,
  activeTask,
  studentContent,
  initialAiFeedback = null,
  readOnly = false,
}: AiSuggestionsTabProps) {
  const feedbackQuery = useAiWritingFeedbackQuery(attemptId, Boolean(attemptId))
  const requestMutation = useRequestAiWritingFeedbackMutation(attemptId)
  const importMutation = useImportAiSuggestionsMutation(attemptId)

  const feedback = feedbackQuery.data?.feedback ?? initialAiFeedback
  const taskFeedback = React.useMemo(
    () => (feedback?.tasks ?? []).find((t) => t.task === activeTask) ?? null,
    [feedback, activeTask]
  )

  const normalizedEssay = React.useMemo(
    () => normalizeEssayText(studentContent),
    [studentContent]
  )

  const locatedErrorsCount = React.useMemo(
    () =>
      (taskFeedback?.errors ?? []).filter(
        (err) => !err.unlocated && err.start !== null && err.end !== null
      ).length,
    [taskFeedback]
  )

  const handleRequestAi = async () => {
    try {
      await requestMutation.mutateAsync()
      toast.success("Đã gửi yêu cầu chấm AI 3 tầng.")
    } catch (err) {
      toast.error(formatApiError(err, "Không thể gửi yêu cầu chấm AI."))
    }
  }

  const handleImportAi = async () => {
    try {
      const res = await importMutation.mutateAsync({ task: activeTask })
      if (res.added > 0) {
        toast.success(
          `Đã chuyển ${res.added} lỗi AI vào đề xuất sửa Task ${activeTask}.`
        )
      } else {
        toast.info("Không có lỗi mới nào có thể đưa vào đề xuất sửa.")
      }
    } catch (err) {
      toast.error(
        formatApiError(err, "Không thể đưa lỗi AI vào đề xuất sửa.")
      )
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <WritingFeedbackCard
        feedback={feedback}
        role="teacher"
        isLoading={feedbackQuery.isLoading && !initialAiFeedback}
        isRequesting={requestMutation.isPending}
        requestError={requestMutation.error}
        activeTask={activeTask}
        onRequestFeedback={() => void handleRequestAi()}
      />

      {feedback?.status === "succeeded" && taskFeedback && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2.5">
            <div className="text-xs text-muted-foreground">
              Tìm thấy{" "}
              <strong className="text-foreground">
                {taskFeedback.errors.length}
              </strong>{" "}
              lỗi ({locatedErrorsCount} lỗi đã định vị vị trí)
            </div>
            <Button
              type="button"
              size="sm"
              variant="default"
              disabled={readOnly || locatedErrorsCount === 0 || importMutation.isPending}
              isLoading={importMutation.isPending}
              onClick={() => void handleImportAi()}
              className="h-8 gap-1.5 text-xs font-semibold"
            >
              <IconWand className="size-3.5" aria-hidden />
              Chuyển lỗi AI vào Suggest
            </Button>
          </div>

          <WritingErrorOverlay
            essayText={normalizedEssay}
            errors={taskFeedback.errors}
          />

          <BandUpRewriteList rewrites={taskFeedback.bandUpRewrites} />
        </>
      )}
    </div>
  )
}
