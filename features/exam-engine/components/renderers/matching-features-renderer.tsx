"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { IconFlag } from "@tabler/icons-react"
import { formatQuestionRange } from "@/features/exam-engine/lib/exam-flow"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { SelectableHighlightedText } from "@/features/exam-engine/components/highlight-layer"
import { questionAnchorId } from "@/features/exam-engine/lib/question-nav"
import type { CandidateQuestionGroup } from "@/lib/api/types"
import type { BlankAnswers } from "./inline-blank"
import { GroupInstructions, PromptText } from "./shared-text"

// ─── Matching Features — matrix (≤5) or pill list (>5) ────────────────────────
export function MatchingFeaturesRenderer({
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
  const features =
    (config.featuresPool as Array<{ id: string; text: string }>) ?? []
  const allowReuse = (config.allowReuse as boolean | undefined) ?? true

  const header = (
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
    </div>
  )

  // Small pool → radio matrix (like matching_information)
  if (features.length <= 5) {
    return (
      <div className="space-y-4 rounded-lg border border-border bg-card p-4 sm:p-5">
        {header}
        <div className="overflow-x-auto rounded-lg border border-border bg-card shadow-xs">
          <table className="w-full table-fixed border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-muted/40">
                <th className="sticky left-0 z-20 bg-muted/90 backdrop-blur-xs border-b border-r border-border px-3.5 py-2.5 text-left text-xs font-semibold text-muted-foreground shadow-[2px_0_4px_-2px_rgba(0,0,0,0.06)]">
                  Phát biểu / Nhận định
                </th>
                {features.map((f) => (
                  <th
                    key={f.id}
                    title={f.text}
                    className="w-10 min-w-10 max-w-10 sm:w-12 sm:min-w-12 sm:max-w-12 border-b border-l border-border/60 px-0.5 py-2 text-center align-bottom"
                  >
                    <div className="flex flex-col items-center gap-0.5">
                      <span className="font-mono text-sm font-bold text-foreground sm:text-base">
                        {f.id}
                      </span>
                      {f.text && (
                        <span
                          className="max-w-16 truncate text-[9px] font-normal text-muted-foreground"
                          title={f.text}
                        >
                          <RichText text={f.text} />
                        </span>
                      )}
                    </div>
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
                    {features.map((f) => {
                      const isSelected = answer === f.id
                      return (
                        <td
                          key={f.id}
                          onClick={() => onAnswer(q.id, f.id)}
                          className="w-10 min-w-10 max-w-10 sm:w-12 sm:min-w-12 sm:max-w-12 border-l border-border/60 px-0.5 py-2 text-center align-middle cursor-pointer hover:bg-muted/30 transition-colors"
                        >
                          <button
                            type="button"
                            tabIndex={-1}
                            onClick={(e) => {
                              e.stopPropagation()
                              onAnswer(q.id, f.id)
                            }}
                            className={cn(
                              "mx-auto flex size-5 sm:size-5.5 items-center justify-center rounded-full border transition-all cursor-pointer",
                              isSelected
                                ? "border-primary bg-primary text-primary-foreground shadow-xs"
                                : "border-border-strong bg-background hover:border-primary/60"
                            )}
                            aria-label={`Câu ${q.questionNumber}: Chọn ${f.id}`}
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

  // Large pool → fixed list + pill buttons with name preview
  return (
    <div className="space-y-4 rounded-lg border border-border bg-card p-4 sm:p-5">
      {header}

      <div className="rounded-lg border border-border bg-muted/20 p-3">
        <p className="mb-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">
          Danh sách đặc điểm
        </p>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {features.map((f) => (
            <div key={f.id} className="flex gap-2 text-sm">
              <span className="w-5 shrink-0 font-mono font-bold text-primary">
                {f.id}
              </span>
              <span className="text-foreground">
                {highlightable ? (
                  <SelectableHighlightedText
                    targetId={`feat-${group.id}-${f.id}`}
                    text={f.text}
                  />
                ) : (
                  <RichText text={f.text} />
                )}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {group.questions.map((q) => {
          const answer = answers[q.id]?.value ?? ""
          const isFlagged = !!flagged[q.id]
          const selected = features.find((f) => f.id === answer)
          return (
            <div
              key={q.id}
              id={questionAnchorId(q.id)}
              data-question-id={q.id}
              className="space-y-2 rounded-lg border border-border p-3"
            >
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/10 font-mono text-xs font-bold text-primary">
                  {q.questionNumber}
                </span>
                <div className="flex-1 min-w-0 text-sm leading-snug text-foreground">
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
                    "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md md:size-auto",
                    isFlagged
                      ? "text-[var(--warning)]"
                      : "text-muted-foreground/40 hover:text-muted-foreground"
                  )}
                >
                  <IconFlag size={14} />
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pl-9">
                {features.map((f) => {
                  const isSelected = answer === f.id
                  return (
                    <button
                      key={f.id}
                      type="button"
                      title={f.text}
                      onClick={() => onAnswer(q.id, f.id)}
                      className={cn(
                        "min-h-11 min-w-11 rounded-md border px-2.5 py-1 font-mono text-sm font-bold tabular-nums transition-colors md:min-h-8 md:min-w-9 sm:text-base",
                        isSelected
                          ? "border-primary bg-primary text-primary-foreground shadow-xs"
                          : "border-border bg-muted/40 text-muted-foreground hover:bg-muted"
                      )}
                    >
                      {f.id}
                    </button>
                  )
                })}
                {selected && (
                  <span className="ml-1 rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                    <RichText text={selected.text} />
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
