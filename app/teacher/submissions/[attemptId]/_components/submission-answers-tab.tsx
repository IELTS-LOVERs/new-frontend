"use client"

import { IconAlertTriangle, IconCircleCheck } from "@tabler/icons-react"
import { WritingPendingBadge } from "@/components/shared/status-badge"
import { Card, CardContent } from "@/components/ui/card"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { AttemptResultDetail } from "@/lib/api/types"
import { cn } from "@/lib/utils"

const ANSWER_FILTERS = [
  { value: "all", label: "Tất cả" },
  { value: "wrong", label: "Sai" },
  { value: "correct", label: "Đúng" },
  { value: "blank", label: "Bỏ trống" },
] as const

export interface SubmissionAnswersTabProps {
  details: AttemptResultDetail[]
  answerFilter: string
  onAnswerFilterChange: (next: string | null) => void
  correct: number
  wrong: number
  blank: number
  writingGraded: boolean
}

export function SubmissionAnswersTab({
  details,
  answerFilter,
  onAnswerFilterChange,
  correct,
  wrong,
  blank,
  writingGraded,
}: SubmissionAnswersTabProps) {
  const filteredDetails = details.filter((d) => {
    if (answerFilter === "correct") return d.isCorrect
    if (answerFilter === "wrong") return !d.isCorrect && !!d.studentAnswer
    if (answerFilter === "blank") return !d.studentAnswer
    return true
  })

  return (
    <div className="flex flex-col gap-4">
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        value={answerFilter}
        onValueChange={(value) => {
          if (value) onAnswerFilterChange(value === "all" ? null : value)
        }}
        aria-label="Lọc câu trả lời"
        className="flex-wrap"
      >
        {ANSWER_FILTERS.map((f) => (
          <ToggleGroupItem key={f.value} value={f.value} className="text-xs">
            <span>{f.label}</span>
            {f.value === "correct" && (
              <span className="font-mono tabular-nums">({correct})</span>
            )}
            {f.value === "wrong" && (
              <span className="font-mono tabular-nums">({wrong})</span>
            )}
            {f.value === "blank" && (
              <span className="font-mono tabular-nums">({blank})</span>
            )}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <Card padding="none">
        <CardContent className="divide-y divide-border">
          {filteredDetails.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Không có câu trả lời ở mục này.
            </p>
          ) : (
            filteredDetails.map((d) => (
              <div key={d.questionId} className="flex items-start gap-3 p-4">
                <span
                  className={cn(
                    "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md",
                    d.isCorrect
                      ? "bg-[var(--success-bg)] text-[var(--success)]"
                      : "bg-destructive/10 text-destructive"
                  )}
                >
                  {d.isCorrect ? (
                    <IconCircleCheck className="size-3.5" aria-hidden />
                  ) : (
                    <IconAlertTriangle className="size-3.5" aria-hidden />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">
                    {d.questionNumber ? `Câu ${d.questionNumber}` : d.questionId}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-muted-foreground">
                      Học sinh:{" "}
                      <span
                        className={cn(
                          "font-mono font-semibold",
                          d.isCorrect ? "text-[var(--success)]" : "text-destructive"
                        )}
                      >
                        {d.studentAnswer || "(bỏ trống)"}
                      </span>
                    </span>
                    {!d.isCorrect && (
                      <span className="text-muted-foreground">
                        · Đáp án:{" "}
                        <span className="font-mono font-semibold text-foreground">
                          {d.acceptedAnswers.join(" / ")}
                        </span>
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
    </div>
  )
}
