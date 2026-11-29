"use client"

import * as React from "react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { IconFlag } from "@tabler/icons-react"
import { formatQuestionRange } from "@/features/exam-engine/lib/exam-flow"
import { questionAnchorId } from "@/features/exam-engine/lib/question-nav"
import type { CandidateQuestionGroup } from "@/lib/api/types"
import type { BlankAnswers } from "./inline-blank"
import {
  GroupInstructions,
  OptionContent,
  PromptText,
  hasTextSelection,
} from "./shared-text"

export function computeMaxSelections(
  rawMax: number | undefined,
  questionCount: number,
  optionCount: number
): number {
  const effectiveRaw = rawMax || questionCount || 2
  const isMultiQuestion = questionCount > 1
  return Math.max(
    1,
    isMultiQuestion
      ? Math.min(effectiveRaw, questionCount)
      : optionCount > 0
        ? Math.min(effectiveRaw, optionCount)
        : effectiveRaw
  )
}

export function MCMGroupRenderer({
  group,
  options,
  answers,
  flagged,
  onAnswer,
  onToggleFlag,
  highlightable = false,
}: {
  group: CandidateQuestionGroup
  options: Array<{ id: string; text: string }>
  answers: BlankAnswers
  flagged: Record<string, true>
  onAnswer: (questionId: string, value: string) => void
  onToggleFlag: (questionId: string) => void
  highlightable?: boolean
}) {
  const config = group.config || {}
  const isMultiQuestion = group.questions.length > 1
  const maxSelections = computeMaxSelections(
    config.maxSelections as number | undefined,
    group.questions.length,
    options.length
  )

  const selectedOptionIds: string[] = isMultiQuestion
    ? group.questions.map((q) => answers[q.id]?.value?.trim()).filter(Boolean)
    : (answers[group.questions[0]?.id]?.value ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)

  const handleToggleOption = (optId: string) => {
    const isSelected = selectedOptionIds.includes(optId)
    if (isSelected) {
      if (isMultiQuestion) {
        const targetQ = group.questions.find(
          (q) => answers[q.id]?.value?.trim() === optId
        )
        if (targetQ) onAnswer(targetQ.id, "")
      } else if (group.questions[0]) {
        const remaining = selectedOptionIds.filter((id) => id !== optId)
        onAnswer(group.questions[0].id, remaining.join(", "))
      }
      return
    }

    if (selectedOptionIds.length >= maxSelections) {
      toast.warning(`Bạn chỉ được chọn tối đa ${maxSelections} đáp án`)
      return
    }

    if (isMultiQuestion) {
      const emptyQ = group.questions.find((q) => !answers[q.id]?.value?.trim())
      if (emptyQ) {
        onAnswer(emptyQ.id, optId)
      }
    } else if (group.questions[0]) {
      const next = [...selectedOptionIds, optId]
      onAnswer(group.questions[0].id, next.join(", "))
    }
  }

  const firstQ = group.questions[0]

  return (
    <div className="space-y-4 rounded-lg border border-border bg-card p-5">
      <div className="space-y-1">
        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          {formatQuestionRange(group.questions)}
        </p>
        <GroupInstructions group={group} highlightable={highlightable} />
      </div>

      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Chọn đúng {maxSelections} đáp án</span>
          <span className="font-mono font-semibold text-foreground">
            {selectedOptionIds.length} / {maxSelections} đã chọn
          </span>
        </div>

        {(firstQ?.prompt || firstQ?.promptDoc) && (
          <div className="text-sm sm:text-base font-semibold text-foreground leading-relaxed">
            <PromptText
              targetId={`q-${firstQ.id}`}
              text={firstQ.prompt}
              doc={firstQ.promptDoc}
              highlightable={highlightable}
            />
          </div>
        )}

        <div className="space-y-2">
          {options.map((opt) => {
            const isSelected = selectedOptionIds.includes(opt.id)
            return (
              <div
                key={opt.id}
                role="checkbox"
                aria-checked={isSelected}
                tabIndex={0}
                onClick={() => {
                  if (hasTextSelection()) return
                  handleToggleOption(opt.id)
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    handleToggleOption(opt.id)
                  }
                }}
                className={cn(
                  "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-md border px-3.5 py-2.5 text-left text-xs transition-colors sm:text-sm",
                  isSelected
                    ? "border-primary bg-primary/5 font-semibold text-primary shadow-2xs"
                    : "border-border text-foreground hover:bg-muted"
                )}
              >
                <div
                  className={cn(
                    "flex size-5.5 sm:size-6 shrink-0 items-center justify-center rounded border font-mono text-[11px] sm:text-xs font-bold transition-colors select-none",
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-muted-foreground/40 bg-card"
                  )}
                >
                  {opt.id}
                </div>
                <span className="flex-1 select-text">
                  <OptionContent
                    targetId={`opt-${group.id}-${opt.id}`}
                    text={opt.text || opt.id}
                    highlightable={highlightable}
                  />
                </span>
              </div>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-2">
          {group.questions.map((q) => {
            const qAns = answers[q.id]?.value?.trim()
            const isFlag = !!flagged[q.id]
            return (
              <div
                key={q.id}
                id={questionAnchorId(q.id)}
                data-question-id={q.id}
                className="flex items-center gap-1.5 rounded-md border border-border bg-muted/20 px-2 py-1 text-xs"
              >
                <span className="font-mono font-bold text-primary">
                  Câu {q.questionNumber}:
                </span>
                <span className="font-mono font-semibold">
                  {qAns || "(Chưa chọn)"}
                </span>
                <button
                  type="button"
                  onClick={() => onToggleFlag(q.id)}
                  className={cn(
                    "ml-1 flex size-8 items-center justify-center rounded-md md:size-auto",
                    isFlag
                      ? "text-[var(--warning)]"
                      : "text-muted-foreground/30 hover:text-muted-foreground"
                  )}
                  title="Đánh dấu câu này"
                >
                  <IconFlag size={12} />
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
