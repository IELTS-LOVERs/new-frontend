"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { IconFlag } from "@tabler/icons-react"
import { formatQuestionRange } from "@/features/exam-engine/lib/exam-flow"
import { questionAnchorId } from "@/features/exam-engine/lib/question-nav"
import type { CandidateQuestionGroup } from "@/lib/api/types"
import type { BlankAnswers } from "./inline-blank"
import { GroupInstructions, PromptText } from "./shared-text"

export function MatchingInfoRenderer({
  group,
  answers,
  flagged,
  onAnswer,
  onToggleFlag,
  highlightable = false,
}: {
  group: CandidateQuestionGroup
  answers: BlankAnswers
  flagged: Record<string, true>
  onAnswer: (questionId: string, value: string) => void
  onToggleFlag: (questionId: string) => void
  highlightable?: boolean
}) {
  const config = group.config || {}
  const paragraphLabels: string[] =
    Array.isArray(config.paragraphLabels) && config.paragraphLabels.length > 0
      ? (config.paragraphLabels as string[])
      : ["A", "B", "C", "D", "E", "F", "G"]
  const allowReuse = (config.allowReuse as boolean | undefined) ?? true
  const lastLabel = paragraphLabels[paragraphLabels.length - 1]

  return (
    <div className="space-y-4 rounded-lg border border-border bg-card p-4 sm:p-5">
      <div className="space-y-1">
        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          {formatQuestionRange(group.questions)}
        </p>
        <GroupInstructions group={group} highlightable={highlightable} />
        {allowReuse && (
          <p className="text-xs font-semibold text-primary">
            NB: You may use any letter more than once.
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          Chọn chữ cái của đoạn văn (A–{lastLabel}) có chứa thông tin tương
          ứng với mỗi nhận định.
        </p>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-card shadow-xs">
        <table className="w-full table-fixed border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="bg-muted/40">
              <th className="sticky left-0 z-20 bg-muted/90 backdrop-blur-xs border-b border-r border-border px-3.5 py-2.5 text-left text-xs font-semibold text-muted-foreground shadow-[2px_0_4px_-2px_rgba(0,0,0,0.06)]">
                Phát biểu / Nhận định
              </th>
              {paragraphLabels.map((label) => (
                <th
                  key={label}
                  className="w-8 min-w-8 max-w-8 sm:w-10 sm:min-w-10 sm:max-w-10 border-b border-l border-border/60 px-0.5 py-2.5 text-center font-mono text-sm font-bold text-foreground sm:text-base"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {group.questions.map((q) => {
              const answer = answers[q.id]?.value ?? ""
              const isFlagged = !!flagged[q.id]
              return (
                <tr
                  key={q.id}
                  id={questionAnchorId(q.id)}
                  data-question-id={q.id}
                  className="transition-colors hover:bg-muted/20"
                >
                  <td className="sticky left-0 z-10 bg-card border-r border-border px-3.5 py-2.5 align-middle shadow-[2px_0_4px_-2px_rgba(0,0,0,0.06)]">
                    <div className="flex items-start gap-2">
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded bg-primary/10 font-mono text-xs font-bold text-primary">
                        {q.questionNumber}
                      </span>
                      <div className="flex-1 min-w-0 text-xs sm:text-sm leading-snug text-foreground select-text break-words">
                        <PromptText
                          targetId={`q-${q.id}`}
                          text={q.prompt}
                          doc={q.promptDoc}
                          highlightable={highlightable}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleFlag(q.id)}
                        className={cn(
                          "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md transition-colors md:size-auto",
                          isFlagged
                            ? "text-[var(--warning)]"
                            : "text-muted-foreground/30 hover:text-muted-foreground"
                        )}
                        title="Đánh dấu câu này"
                      >
                        <IconFlag size={14} />
                      </button>
                    </div>
                  </td>
                  {paragraphLabels.map((label) => {
                    const isSelected = answer === label
                    return (
                      <td
                        key={label}
                        onClick={() => onAnswer(q.id, label)}
                        className="w-8 min-w-8 max-w-8 sm:w-10 sm:min-w-10 sm:max-w-10 border-l border-border/60 px-0.5 py-2 text-center align-middle cursor-pointer hover:bg-muted/30 transition-colors"
                      >
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={(e) => {
                            e.stopPropagation()
                            onAnswer(q.id, label)
                          }}
                          className={cn(
                            "mx-auto flex size-5 sm:size-5.5 items-center justify-center rounded-full border transition-all cursor-pointer",
                            isSelected
                              ? "border-primary bg-primary text-primary-foreground shadow-xs"
                              : "border-border-strong bg-background hover:border-primary/60"
                          )}
                          aria-label={`Câu ${q.questionNumber}: Chọn đoạn ${label}`}
                        >
                          {isSelected && (
                            <span className="size-2 rounded-full bg-primary-foreground" />
                          )}
                        </button>
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
