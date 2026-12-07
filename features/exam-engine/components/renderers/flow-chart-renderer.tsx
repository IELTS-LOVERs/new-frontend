"use client"

import * as React from "react"
import { IconChevronDown } from "@tabler/icons-react"
import { splitFlowSteps } from "@/features/exam-engine/lib/template-layout"
import type {
  CandidateQuestionGroup,
  RichDoc,
  RichTextNodeJSON,
} from "@/lib/api/types"
import {
  renderInlineBlanks,
  UnplacedQuestionsList,
  type BlankAnswers,
  type BlankRenderContext,
} from "./inline-blank"
import { renderRichDocNodeWithBlanks } from "./rich-doc-template-renderer"
import { useRichMedia } from "./shared-text"

export function extractFlowDocStepNodes(doc: RichDoc): RichTextNodeJSON[] {
  const steps: RichTextNodeJSON[] = []
  for (const node of doc.content ?? []) {
    if (node.type === "bulletList" || node.type === "orderedList") {
      for (const item of node.content ?? []) {
        if (item.type === "listItem") steps.push(item)
      }
    } else if ((node.content?.length ?? 0) > 0) {
      steps.push(node)
    }
  }
  return steps
}

// ─── Flow Chart Completion — step cards joined by arrows ──────────────────────
export function FlowChartRenderer({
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
  const templateDoc = group.config?.templateDoc as RichDoc | null | undefined
  const steps = React.useMemo(() => splitFlowSteps(template), [template])
  const docSteps = React.useMemo(
    () => (templateDoc ? extractFlowDocStepNodes(templateDoc) : []),
    [templateDoc]
  )

  const resolvedRichMedia = useRichMedia()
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
    highlightPrefix: `grp-${group.id}-flow`,
    richMedia: resolvedRichMedia,
  }

  const stepNodes =
    docSteps.length > 0
      ? docSteps.map((stepNode, i) => (
          <React.Fragment key={i}>
            {i > 0 && (
              <div className="flex justify-center py-0.5 text-muted-foreground/70">
                <IconChevronDown size={22} />
              </div>
            )}
            <div className="rounded-lg border border-border bg-card p-3.5 shadow-xs">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/10 font-mono text-[11px] font-bold tabular-nums text-primary">
                  {i + 1}
                </span>
                <div className="exam-prose flex-1 text-[15px] leading-relaxed text-foreground sm:text-base md:text-[17px]">
                  {renderRichDocNodeWithBlanks(stepNode, ctx, `flow-doc-${i}`)}
                </div>
              </div>
            </div>
          </React.Fragment>
        ))
      : steps.map((step, i) => (
          <React.Fragment key={i}>
            {i > 0 && (
              <div className="flex justify-center py-0.5 text-muted-foreground/70">
                <IconChevronDown size={22} />
              </div>
            )}
            <div className="rounded-lg border border-border bg-card p-3.5 shadow-xs">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/10 font-mono text-[11px] font-bold tabular-nums text-primary">
                  {i + 1}
                </span>
                <div className="flex-1 text-[15px] leading-relaxed text-foreground sm:text-base md:text-[17px]">
                  {renderInlineBlanks(step, ctx, `step-${i}`)}
                </div>
              </div>
            </div>
          </React.Fragment>
        ))

  const unplacedQuestions = group.questions.filter(
    (q) => !matched.has(q.questionNumber)
  )

  return (
    <div className="space-y-0.5">
      {stepNodes}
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
