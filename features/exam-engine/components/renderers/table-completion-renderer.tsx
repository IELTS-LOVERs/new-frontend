"use client"

import * as React from "react"
import { parseMarkdownTable } from "@/features/exam-engine/lib/template-layout"
import type { CandidateQuestionGroup } from "@/lib/api/types"
import {
  renderInlineBlanks,
  UnplacedQuestionsList,
  type BlankAnswers,
  type BlankRenderContext,
} from "./inline-blank"

// ─── Table Completion — real HTML table ──────────────────────────────────────
export function TableCompletionRenderer({
  group,
  answers,
  flagged,
  onAnswer,
  onToggleFlag,
  maxWords,
  highlightable = false,
}: {
  group: CandidateQuestionGroup
  answers: BlankAnswers
  flagged: Record<string, true>
  onAnswer: (questionId: string, value: string) => void
  onToggleFlag: (questionId: string) => void
  maxWords?: number
  highlightable?: boolean
}) {
  const template = (group.config?.template as string) ?? ""
  const parsed = React.useMemo(() => parseMarkdownTable(template), [template])
  if (!parsed) return null

  const matched = new Set<number>()
  const ctx: BlankRenderContext = {
    questions: group.questions,
    answers,
    flagged,
    onAnswer,
    onToggleFlag,
    maxWords,
    matched,
    highlightable,
    highlightPrefix: `grp-${group.id}-tbl`,
  }

  const headerCells = parsed.header.map((cell, i) => (
    <th
      key={i}
      className="border border-border bg-muted/40 px-3 py-2.5 text-left text-[15px] font-bold text-foreground sm:text-base md:text-[17px]"
    >
      {renderInlineBlanks(cell, ctx, `th-${i}`, true)}
    </th>
  ))

  const bodyRows = parsed.rows.map((row, r) => (
    <tr key={r} className="align-top transition-colors hover:bg-muted/20">
      {row.map((cell, c) => (
        <td
          key={c}
          className="border border-border p-2.5 align-top text-[15px] leading-relaxed text-foreground sm:p-3 sm:text-base md:text-[17px]"
        >
          {renderInlineBlanks(cell, ctx, `td-${r}-${c}`, true)}
        </td>
      ))}
    </tr>
  ))

  const unplacedQuestions = group.questions.filter(
    (q) => !matched.has(q.questionNumber)
  )

  return (
    <div className="space-y-3">
      {parsed.preamble && (
        <div className="text-[15px] leading-relaxed whitespace-pre-line text-foreground sm:text-base md:text-[17px]">
          {renderInlineBlanks(parsed.preamble, ctx, "pre", false)}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[480px] border-collapse">
          <thead>
            <tr>{headerCells}</tr>
          </thead>
          <tbody>{bodyRows}</tbody>
        </table>
      </div>

      {parsed.trailing && (
        <div className="text-[15px] leading-relaxed whitespace-pre-line text-foreground sm:text-base md:text-[17px]">
          {renderInlineBlanks(parsed.trailing, ctx, "post", false)}
        </div>
      )}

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
