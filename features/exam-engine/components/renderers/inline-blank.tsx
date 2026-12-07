"use client"

import * as React from "react"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { IconFlag } from "@tabler/icons-react"
import {
  INLINE_TOKEN_SPLIT,
  parseInlineToken,
  resolveInlineBlankQuestion,
  type BlankAnswers,
} from "@/features/exam-engine/lib/exam-flow"
import {
  RichText,
  renderRichTextNodes,
} from "@/features/exam-engine/components/rich-text"
import { RichDocView } from "@/features/rich-text/render"
import { SelectableRichDoc } from "@/features/rich-text/selectable"
import { SelectableHighlightedText } from "@/features/exam-engine/components/highlight-layer"
import { parseRichText } from "@/features/exam-engine/lib/rich-text"
import { questionAnchorId } from "@/features/exam-engine/lib/question-nav"
import { getExamThemeClass, useExamSessionStore } from "@/stores/exam-session.store"
import type { CandidateQuestionItem } from "@/lib/api/types"
import { useRichMedia } from "./shared-text"

export type { BlankAnswers }

export interface BlankRenderContext {
  questions: CandidateQuestionItem[]
  answers: BlankAnswers
  flagged: Record<string, true>
  onAnswer: (questionId: string, value: string) => void
  onToggleFlag: (questionId: string) => void
  optionsPool?: Array<{ id: string; text: string }>
  maxWords?: number
  /** #14: false → once a summary answer is selected it cannot be changed. */
  allowChangeAnswer?: boolean
  matched: Set<number>
  highlightable?: boolean
  highlightPrefix?: string
  richMedia?: Record<string, string>
}

/**
 * Inline `[X]` / `{{qX}}` blanks are split by `INLINE_TOKEN_SPLIT` (imported
 * from the exam-flow lib) and each token's question number is read by
 * `parseInlineToken`.
 */
export function InlineBlank({
  q,
  ctx,
  compact,
}: {
  q: CandidateQuestionItem
  ctx: BlankRenderContext
  compact?: boolean
}) {
  const answer = ctx.answers[q.id]?.value ?? ""
  const isFlag = !!ctx.flagged[q.id]
  const answerLocked = ctx.allowChangeAnswer === false && answer !== ""
  const uiTheme = useExamSessionStore((s) => s.ui.theme)
  const themeClass = getExamThemeClass(uiTheme)
  return (
    <span
      id={questionAnchorId(q.id)}
      data-question-id={q.id}
      className={cn(
        "inline-flex items-center gap-1.5 align-baseline",
        compact ? "mx-0.5" : "mx-1.5 my-1"
      )}
    >
      <span
        className={cn(
          "flex shrink-0 items-center justify-center rounded bg-primary/10 font-mono font-bold text-primary",
          compact ? "h-5 min-w-5 px-1 text-[11px]" : "size-6 text-xs"
        )}
      >
        {q.questionNumber}
      </span>
      {ctx.optionsPool && ctx.optionsPool.length > 0 ? (
        <Select
          value={answer || "__clear__"}
          onValueChange={(value) =>
            ctx.onAnswer(q.id, value === "__clear__" ? "" : value)
          }
          disabled={answerLocked}
        >
          <SelectTrigger
            size="sm"
            aria-label={`Câu ${q.questionNumber}`}
            title={answerLocked ? "Đã chọn đáp án, không thể đổi" : undefined}
            className={cn(
              "h-11! max-w-[calc(100vw-3rem)] font-sans text-base font-medium md:h-8!",
              compact ? "px-2" : "px-2.5"
            )}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent
            position="popper"
            className={cn(
              themeClass,
              "min-w-[min(15rem,calc(100vw-1.5rem))] max-w-[min(26rem,calc(100vw-1.5rem))]"
            )}
          >
            <SelectGroup className="p-0.5">
              <SelectItem
                value="__clear__"
                className="border-b border-border/40 font-mono text-muted-foreground"
              >
                [{q.questionNumber}]
              </SelectItem>
              {ctx.optionsPool.map((opt) => (
                <SelectItem
                  key={opt.id}
                  value={opt.id}
                  className="border-b border-border/35 last:border-b-0"
                >
                  <span className="font-mono font-semibold text-primary">
                    {opt.id}
                  </span>
                  {opt.text && opt.text !== opt.id ? ` - ${opt.text}` : ""}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      ) : (
        <input
          type="text"
          value={answer}
          onChange={(e) => ctx.onAnswer(q.id, e.target.value)}
          placeholder={
            ctx.maxWords ? `≤ ${ctx.maxWords} từ` : `[${q.questionNumber}]`
          }
          className={cn(
            "h-10 rounded-md border border-border bg-background text-base font-medium focus:border-primary focus:outline-2 focus:outline-transparent sm:text-sm md:h-8",
            compact ? "w-28 px-2" : "w-32 px-2.5 sm:w-44"
          )}
        />
      )}
      {answerLocked &&
        ctx.optionsPool &&
        ctx.optionsPool.length > 0 &&
        !compact && (
          <span className="whitespace-nowrap text-[10px] font-medium text-muted-foreground">
            Đã chọn đáp án, không thể đổi
          </span>
        )}
      <button
        type="button"
        onClick={() => ctx.onToggleFlag(q.id)}
        className={cn(
          "flex size-9 items-center justify-center rounded-md md:size-auto md:p-0.5",
          isFlag
            ? "text-[var(--warning)]"
            : "text-muted-foreground/30 hover:text-muted-foreground"
        )}
        title="Đánh dấu câu"
      >
        <IconFlag size={13} />
      </button>
    </span>
  )
}

export function renderPlainTextBlanks(
  text: string,
  ctx: BlankRenderContext,
  keyPrefix: string,
  compact = false
): React.ReactNode[] {
  const parts = text.split(INLINE_TOKEN_SPLIT)
  const nodes: React.ReactNode[] = []
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]
    if (!part) continue
    const num = parseInlineToken(part)
    if (num !== null) {
      const q = resolveInlineBlankQuestion(ctx.questions, num)
      if (q) {
        ctx.matched.add(q.questionNumber)
        nodes.push(
          <InlineBlank
            key={`${keyPrefix}-q-${q.id}-${i}`}
            q={q}
            ctx={ctx}
            compact={compact}
          />
        )
      } else {
        nodes.push(
          <span
            key={`${keyPrefix}-miss-${i}`}
            className="font-mono text-muted-foreground"
          >
            [{num}]
          </span>
        )
      }
    } else {
      const targetId = ctx.highlightPrefix
        ? `${ctx.highlightPrefix}-${keyPrefix}-txt-${i}`
        : `${keyPrefix}-txt-${i}`
      nodes.push(
        <span
          key={`${keyPrefix}-txt-${i}`}
          className="leading-relaxed whitespace-pre-wrap"
        >
          {ctx.highlightable ? (
            <SelectableHighlightedText targetId={targetId} text={part} />
          ) : (
            part
          )}
        </span>
      )
    }
  }
  return nodes
}

export function renderInlineBlanks(
  text: string,
  ctx: BlankRenderContext,
  keyPrefix: string,
  compact = false
): React.ReactNode[] {
  return renderRichTextNodes(parseRichText(text), keyPrefix, (value, key) =>
    renderPlainTextBlanks(value, ctx, key, compact)
  )
}

export function UnplacedQuestionsList({
  questions,
  answers,
  flagged,
  onAnswer,
  onToggleFlag,
  highlightable = false,
}: {
  questions: CandidateQuestionItem[]
  answers: BlankAnswers
  flagged: Record<string, true>
  onAnswer: (questionId: string, value: string) => void
  onToggleFlag: (questionId: string) => void
  highlightable?: boolean
}) {
  const richMedia = useRichMedia()
  if (questions.length === 0) return null
  return (
    <div className="space-y-2.5 pt-2">
      {questions.map((q) => {
        const answer = answers[q.id]?.value ?? ""
        const isFlag = !!flagged[q.id]
        return (
          <div
            key={q.id}
            id={questionAnchorId(q.id)}
            data-question-id={q.id}
            className="flex items-center gap-3 rounded-lg border border-border bg-card p-2.5"
          >
            <span className="flex size-6 shrink-0 items-center justify-center rounded bg-primary/10 font-mono text-xs font-bold text-primary">
              {q.questionNumber}
            </span>
            <div className="flex-1 min-w-0 text-xs text-foreground">
              {q.promptDoc ? (
                highlightable ? (
                  <SelectableRichDoc
                    targetId={`q-${q.id}`}
                    doc={q.promptDoc}
                    richMedia={richMedia}
                  />
                ) : (
                  <RichDocView doc={q.promptDoc} richMedia={richMedia} />
                )
              ) : highlightable ? (
                <SelectableHighlightedText
                  targetId={`q-${q.id}`}
                  text={q.prompt}
                />
              ) : (
                <RichText text={q.prompt} />
              )}
            </div>
            <Input
              value={answer}
              onChange={(e) => onAnswer(q.id, e.target.value)}
              placeholder="Nhập câu trả lời..."
              className="h-11 w-44 text-xs font-medium md:h-8"
            />
            <button
              type="button"
              onClick={() => onToggleFlag(q.id)}
              className={cn(
                "flex size-9 items-center justify-center rounded-md md:size-auto md:p-1",
                isFlag
                  ? "text-[var(--warning)]"
                  : "text-muted-foreground/40 hover:text-muted-foreground"
              )}
            >
              <IconFlag size={13} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
