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
    <div className="space-y-4 rounded-lg border border-border bg-card p-3 sm:p-5">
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

      <div className="@container">
        <div
          tabIndex={0}
          role="region"
          aria-label="Bảng chọn đoạn văn"
          className="overflow-x-auto rounded-lg border border-border bg-card shadow-xs"
        >
          <div className="w-full @[560px]:w-max @[560px]:min-w-full">
            <div
              aria-hidden="true"
              className="hidden border-b border-border bg-muted/40 @[560px]:flex"
            >
              <div className="min-w-[220px] flex-1 px-3.5 py-2.5 text-left text-xs font-semibold text-muted-foreground">
                Phát biểu / Nhận định
              </div>
              {paragraphLabels.map((label) => (
                <div
                  key={label}
                  className="w-10 shrink-0 border-l border-border/60 px-0.5 py-2.5 text-center font-mono text-sm font-bold text-foreground"
                >
                  {label}
                </div>
              ))}
            </div>

            <div className="divide-y divide-border">
              {group.questions.map((q) => {
                const answer = answers[q.id]?.value ?? ""
                const isFlagged = !!flagged[q.id]
                return (
                  <div
                    key={q.id}
                    id={questionAnchorId(q.id)}
                    data-question-id={q.id}
                    className="flex flex-col transition-colors hover:bg-muted/20 @[560px]:flex-row @[560px]:items-stretch"
                  >
                    <div className="flex items-start gap-2.5 px-3 pt-3 pb-2 @[560px]:min-w-[220px] @[560px]:flex-1 @[560px]:items-center @[560px]:px-3.5 @[560px]:py-2.5">
                      <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded bg-primary/10 font-mono text-xs font-bold tabular-nums text-primary @[560px]:mt-0 @[560px]:size-5">
                        {q.questionNumber}
                      </span>
                      <div className="min-w-0 flex-1 text-sm leading-relaxed break-words text-foreground select-text @[560px]:leading-snug">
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
                        aria-label={`Đánh dấu câu ${q.questionNumber}`}
                        aria-pressed={isFlagged}
                        className={cn(
                          "flex size-10 shrink-0 items-center justify-center rounded-md transition-colors @[560px]:size-7",
                          isFlagged
                            ? "text-[var(--warning)]"
                            : "text-muted-foreground/35 hover:text-muted-foreground"
                        )}
                        title="Đánh dấu câu này"
                      >
                        <IconFlag size={15} aria-hidden="true" />
                      </button>
                    </div>

                    <div
                      role="radiogroup"
                      aria-label={`Câu ${q.questionNumber}: Chọn đoạn văn`}
                      className="flex flex-wrap items-center gap-1.5 px-3 pt-1 pb-3 @[560px]:shrink-0 @[560px]:flex-nowrap @[560px]:items-stretch @[560px]:gap-0 @[560px]:p-0"
                    >
                      {paragraphLabels.map((label) => {
                        const isSelected = answer === label
                        return (
                          <button
                            key={label}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            aria-label={`Câu ${q.questionNumber}: Chọn đoạn ${label}`}
                            onClick={() => onAnswer(q.id, label)}
                            className={cn(
                              "flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md border font-mono text-sm font-bold transition-colors @[560px]:min-h-0 @[560px]:min-w-0 @[560px]:w-10 @[560px]:shrink-0 @[560px]:rounded-none @[560px]:border-0 @[560px]:border-l @[560px]:border-border/60 @[560px]:bg-transparent @[560px]:px-0.5 @[560px]:py-2 @[560px]:hover:bg-muted/30",
                              isSelected
                                ? "border-primary bg-primary text-primary-foreground shadow-xs @[560px]:bg-transparent @[560px]:text-foreground @[560px]:shadow-none"
                                : "border-border bg-muted/40 text-foreground hover:border-primary/60 hover:bg-muted @[560px]:bg-transparent"
                            )}
                          >
                            <span className="@[560px]:hidden">{label}</span>
                            <span
                              aria-hidden="true"
                              className={cn(
                                "hidden size-5 items-center justify-center rounded-full border transition-all @[560px]:flex",
                                isSelected
                                  ? "border-primary bg-primary text-primary-foreground shadow-xs"
                                  : "border-border-strong bg-background hover:border-primary/60"
                              )}
                            >
                              {isSelected && (
                                <span className="size-2 rounded-full bg-primary-foreground" />
                              )}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
