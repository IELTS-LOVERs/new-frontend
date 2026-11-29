"use client"

import * as React from "react"
import {
  INLINE_TOKEN_SPLIT,
  parseInlineToken,
  resolveInlineBlankQuestion,
} from "@/features/exam-engine/lib/exam-flow"
import { applyMarks } from "@/features/rich-text/render"
import { blockStyle } from "@/features/rich-text/style-utils"
import { SelectableHighlightedText } from "@/features/exam-engine/components/highlight-layer"
import type {
  CandidateQuestionItem,
  RichDoc,
  RichTextNodeJSON,
} from "@/lib/api/types"
import {
  InlineBlank,
  UnplacedQuestionsList,
  type BlankAnswers,
  type BlankRenderContext,
} from "./inline-blank"

export function renderRichDocLeafWithBlanks(
  text: string,
  marks: RichTextNodeJSON["marks"],
  ctx: BlankRenderContext,
  keyPrefix: string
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
          <InlineBlank key={`${keyPrefix}-q-${q.id}-${i}`} q={q} ctx={ctx} />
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
      const leaf = ctx.highlightable ? (
        <SelectableHighlightedText targetId={targetId} text={part} />
      ) : (
        part
      )
      nodes.push(
        <React.Fragment key={`${keyPrefix}-txt-${i}`}>
          {applyMarks(leaf, marks)}
        </React.Fragment>
      )
    }
  }
  return nodes
}

export function renderRichDocNodeWithBlanks(
  node: RichTextNodeJSON,
  ctx: BlankRenderContext,
  key: string
): React.ReactNode {
  const children = (node.content ?? []).map((child, idx) =>
    renderRichDocNodeWithBlanks(child, ctx, `${key}-${idx}`)
  )
  switch (node.type) {
    case "text":
      return (
        <React.Fragment key={key}>
          {renderRichDocLeafWithBlanks(node.text ?? "", node.marks, ctx, key)}
        </React.Fragment>
      )
    case "hardBreak":
      return <br key={key} />
    case "horizontalRule":
      return <hr key={key} />
    case "paragraph":
      return (
        <p key={key} style={blockStyle(node.attrs)}>
          {children.length > 0 ? children : <br />}
        </p>
      )
    case "heading": {
      const rawLevel = Number(node.attrs?.level ?? 1)
      const level = Math.min(
        3,
        Math.max(1, Number.isFinite(rawLevel) ? rawLevel : 1)
      )
      return React.createElement(
        `h${level}`,
        { key, style: blockStyle(node.attrs) },
        ...children
      )
    }
    case "bulletList":
      return <ul key={key}>{children}</ul>
    case "orderedList": {
      const start = Number(node.attrs?.start)
      return (
        <ol
          key={key}
          start={Number.isFinite(start) && start !== 1 ? start : undefined}
        >
          {children}
        </ol>
      )
    }
    case "listItem":
      return <li key={key}>{children}</li>
    case "blockquote":
      return <blockquote key={key}>{children}</blockquote>
    default:
      return <React.Fragment key={key}>{children}</React.Fragment>
  }
}

export function RichDocTemplateRenderer({
  groupId,
  templateDoc,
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
  templateDoc: RichDoc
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
    highlightPrefix: groupId ? `grp-${groupId}-doc` : "tpl-doc",
  }
  const nodes = (templateDoc.content ?? []).map((node, index) =>
    renderRichDocNodeWithBlanks(node, ctx, `doc-${index}`)
  )
  const unplacedQuestions = questions.filter((q) => !matched.has(q.questionNumber))

  return (
    <div className="space-y-4">
      <div className="exam-prose rounded-lg border border-border/80 bg-muted/10 p-5 sm:p-6 font-serif text-[15px] sm:text-base md:text-[17px] leading-[2.2] text-foreground select-text">
        {nodes}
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
