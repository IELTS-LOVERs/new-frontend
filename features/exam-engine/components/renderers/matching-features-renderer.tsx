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

  const hasFeatureText = features.some((f) => Boolean(f.text?.trim()))

  const legendBox = hasFeatureText ? (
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
            <span className="min-w-0 break-words text-foreground">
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
  ) : null

  // Small pool → radio matrix (like matching_information)
  if (features.length <= 5) {
    return (
      <div className="space-y-4 rounded-lg border border-border bg-card p-3 sm:p-5">
        {header}
        {legendBox}
        <div className="@container">
          <div
            tabIndex={0}
            role="region"
            aria-label="Bảng nối đặc điểm"
            className="overflow-x-auto rounded-lg border border-border bg-card shadow-xs"
          >
            <div className="w-full @[520px]:w-max @[520px]:min-w-full">
              <div
                aria-hidden="true"
                className="hidden border-b border-border bg-muted/40 @[520px]:flex"
              >
                <div className="min-w-[220px] flex-1 px-3.5 py-2.5 text-left text-xs font-semibold text-muted-foreground">
                  Phát biểu / Nhận định
                </div>
                {features.map((f) => (
                  <div
                    key={f.id}
                    title={f.text}
                    className="w-11 shrink-0 border-l border-border/60 px-0.5 py-2.5 text-center font-mono text-sm font-bold text-foreground"
                  >
                    {f.id}
                  </div>
                ))}
              </div>

              <div className="divide-y divide-border">
                {group.questions.map((q) => {
                  const answer = answers[q.id]?.value ?? ""
                  const isFlagged = !!flagged[q.id]
                  const selected = features.find((f) => f.id === answer)
                  return (
                    <div
                      key={q.id}
                      id={questionAnchorId(q.id)}
                      data-question-id={q.id}
                      className="flex flex-col transition-colors hover:bg-muted/20 @[520px]:flex-row @[520px]:items-stretch"
                    >
                      <div className="flex items-start gap-2.5 px-3 pt-3 pb-2 @[520px]:min-w-[220px] @[520px]:flex-1 @[520px]:items-center @[520px]:px-3.5 @[520px]:py-2.5">
                        <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded bg-primary/10 font-mono text-xs font-bold tabular-nums text-primary @[520px]:mt-0 @[520px]:size-5">
                          {q.questionNumber}
                        </span>
                        <div className="min-w-0 flex-1 text-sm leading-relaxed break-words text-foreground select-text @[520px]:leading-snug">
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
                            "flex size-10 shrink-0 items-center justify-center rounded-md transition-colors @[520px]:size-7",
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
                        aria-label={`Câu ${q.questionNumber}: Chọn đặc điểm`}
                        className="flex flex-wrap items-center gap-1.5 px-3 pt-1 pb-3 @[520px]:shrink-0 @[520px]:flex-nowrap @[520px]:items-stretch @[520px]:gap-0 @[520px]:p-0"
                      >
                        {features.map((f) => {
                          const isSelected = answer === f.id
                          return (
                            <button
                              key={f.id}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              title={f.text}
                              aria-label={`Câu ${q.questionNumber}: Chọn ${f.id}`}
                              onClick={() => onAnswer(q.id, f.id)}
                              className={cn(
                                "flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md border font-mono text-sm font-bold transition-colors @[520px]:min-h-0 @[520px]:min-w-0 @[520px]:w-11 @[520px]:shrink-0 @[520px]:rounded-none @[520px]:border-0 @[520px]:border-l @[520px]:border-border/60 @[520px]:bg-transparent @[520px]:px-0.5 @[520px]:py-2 @[520px]:hover:bg-muted/30",
                                isSelected
                                  ? "border-primary bg-primary text-primary-foreground shadow-xs @[520px]:bg-transparent @[520px]:text-foreground @[520px]:shadow-none"
                                  : "border-border bg-muted/40 text-foreground hover:border-primary/60 hover:bg-muted @[520px]:bg-transparent"
                              )}
                            >
                              <span className="@[520px]:hidden">{f.id}</span>
                              <span
                                aria-hidden="true"
                                className={cn(
                                  "hidden size-5 items-center justify-center rounded-full border transition-all @[520px]:flex",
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
                        {selected?.text && (
                          <span className="rounded-md bg-primary/10 px-2 py-1 text-xs font-medium break-words text-primary @[520px]:hidden">
                            <RichText text={selected.text} />
                          </span>
                        )}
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

  // Large pool → fixed list + pill buttons with name preview
  return (
    <div className="space-y-4 rounded-lg border border-border bg-card p-3 sm:p-5">
      {header}
      {legendBox}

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
                <div className="min-w-0 flex-1 text-sm leading-snug text-foreground">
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
                  title="Đánh dấu câu này"
                  className={cn(
                    "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md md:size-auto",
                    isFlagged
                      ? "text-[var(--warning)]"
                      : "text-muted-foreground/40 hover:text-muted-foreground"
                  )}
                >
                  <IconFlag size={14} aria-hidden="true" />
                </button>
              </div>
              <div
                role="radiogroup"
                aria-label={`Câu ${q.questionNumber}: Chọn đặc điểm`}
                className="flex flex-wrap items-center gap-1.5 sm:pl-9"
              >
                {features.map((f) => {
                  const isSelected = answer === f.id
                  return (
                    <button
                      key={f.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-label={`Câu ${q.questionNumber}: Chọn ${f.id}`}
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
                  <span className="ml-1 rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium break-words text-primary">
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
