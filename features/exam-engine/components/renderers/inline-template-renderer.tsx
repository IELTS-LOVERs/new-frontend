"use client"

import * as React from "react"
import type { CandidateQuestionItem } from "@/lib/api/types"
import {
  renderInlineBlanks,
  UnplacedQuestionsList,
  type BlankAnswers,
  type BlankRenderContext,
} from "./inline-blank"

export function InlineTemplateRenderer({
  groupId,
  template,
  questions,
  answers,
  flagged,
  onAnswer,
  onToggleFlag,
  optionsPool,
  maxWords,
  allowChangeAnswer,
  highlightable = false,
}: {
  groupId?: string
  template: string
  questions: CandidateQuestionItem[]
  answers: BlankAnswers
  flagged: Record<string, true>
  onAnswer: (questionId: string, value: string) => void
  onToggleFlag: (questionId: string) => void
  optionsPool?: Array<{ id: string; text: string }>
  maxWords?: number
  allowChangeAnswer?: boolean
  highlightable?: boolean
}) {
  const matched = new Set<number>()
  const ctx: BlankRenderContext = {
    questions,
    answers,
    flagged,
    onAnswer,
    onToggleFlag,
    optionsPool,
    maxWords,
    allowChangeAnswer,
    matched,
    highlightable,
    highlightPrefix: groupId ? `grp-${groupId}-inline` : "tpl-inline",
  }
  const renderedTokens = renderInlineBlanks(template, ctx, "inline")
  const unplacedQuestions = questions.filter(
    (q) => !matched.has(q.questionNumber)
  )

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border/80 bg-muted/10 p-5 sm:p-6 font-serif text-[15px] sm:text-base md:text-[17px] leading-[2.4] text-foreground select-text">
        {renderedTokens}
      </div>

      <UnplacedQuestionsList
        questions={unplacedQuestions}
        answers={answers}
        flagged={flagged}
        onAnswer={onAnswer}
        onToggleFlag={onToggleFlag}
        highlightable={highlightable}
      />
    </div>
  )
}
