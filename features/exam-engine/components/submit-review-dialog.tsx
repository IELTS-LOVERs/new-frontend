"use client"

import * as React from "react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { computeSectionReviews } from "@/features/exam-engine/lib/exam-flow"
import { SKILL_LABEL } from "@/lib/format"
import { cn } from "@/lib/utils"
import { getExamThemeClass, useExamSessionStore } from "@/stores/exam-session.store"

export interface SubmitReviewDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  exam: NonNullable<ReturnType<typeof useExamSessionStore.getState>["exam"]>
  answers: Record<string, { value: string; updatedAt: number; dirty: boolean }>
  flagged: Record<string, true>
  onConfirm: () => void
  submitting: boolean
}

export function SubmitReviewDialog({
  open,
  onOpenChange,
  exam,
  answers,
  flagged,
  onConfirm,
  submitting,
}: SubmitReviewDialogProps) {
  const uiTheme = useExamSessionStore((s) => s.ui.theme)
  const themeClass = getExamThemeClass(uiTheme)

  const sections = React.useMemo(() => {
    if (!open) return []
    return computeSectionReviews(exam, answers, flagged)
  }, [open, exam, answers, flagged])

  const handleOpenChange = React.useCallback(
    (next: boolean) => {
      if (!next && submitting) return
      onOpenChange(next)
    },
    [onOpenChange, submitting]
  )

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent
        className={cn("max-w-md", themeClass)}
        onEscapeKeyDown={(e) => {
          if (submitting) e.preventDefault()
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle className="font-heading text-lg font-bold">
            Xác nhận nộp bài thi
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            Vui lòng rà soát lại tiến độ làm bài trước khi gửi kết quả cuối
            cùng.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-3 py-2 text-xs">
          <div className="space-y-1.5 rounded-lg border border-border bg-muted/20 p-3">
            {sections.map(
              (
                {
                  section: sec,
                  total,
                  answered,
                  flaggedCount,
                  isWriting,
                  wordCounts,
                },
                idx
              ) => (
                <div
                  key={sec.id || `${sec.skill}-${sec.part}-${idx}`}
                  className="flex justify-between font-medium"
                >
                  <span>
                    {SKILL_LABEL[sec.skill] ?? sec.skill}{" "}
                    {sec.part ? `· Part ${sec.part}` : ""} ({total} câu)
                  </span>
                  {isWriting ? (
                    <span className="font-mono tabular-nums text-muted-foreground">
                      {wordCounts
                        .map((w, i) => `Task ${i + 1}: ${w} từ`)
                        .join(" · ")}
                    </span>
                  ) : (
                    <span className="font-mono tabular-nums text-[var(--success)]">
                      {answered} / {total} đã làm
                      {flaggedCount > 0 && (
                        <span className="text-[var(--warning)]">
                          {" "}
                          · {flaggedCount} đánh dấu
                        </span>
                      )}
                    </span>
                  )}
                </div>
              )
            )}
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground">
            Sau khi xác nhận nộp bài, hệ thống sẽ tự động chấm điểm Listening &
            Reading. Bạn sẽ không thể tiếp tục chỉnh sửa bài làm.
          </p>
        </div>

        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel size="sm" disabled={submitting}>
            Quay lại làm tiếp
          </AlertDialogCancel>
          <AlertDialogAction
            size="sm"
            onClick={(e) => {
              e.preventDefault()
              onConfirm()
            }}
            disabled={submitting}
            className="font-bold"
          >
            {submitting ? "Đang nộp…" : "Nộp bài ngay"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
