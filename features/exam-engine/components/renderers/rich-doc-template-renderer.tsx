"use client"

import * as React from "react"
import {
  INLINE_TOKEN_SPLIT,
  parseInlineToken,
  resolveInlineBlankQuestion,
} from "@/features/exam-engine/lib/exam-flow"
import { applyMarks } from "@/features/rich-text/render"
import {
  blockStyle,
  clampWidthPct,
  textAlignStyle,
} from "@/features/rich-text/style-utils"
import { ExamImage } from "@/features/exam-engine/components/exam-media"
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
import { useRichMedia } from "./shared-text"

function isHeaderOnlyRow(row: RichTextNodeJSON): boolean {
  const cells = row.content ?? []
  return cells.length > 0 && cells.every((cell) => cell.type === "tableHeader")
}

function positiveSpan(value: unknown): number | undefined {
  const num = Number(value)
  return Number.isInteger(num) && num > 1 ? num : undefined
}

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
    case "codeBlock":
      return (
        <pre key={key}>
          <code>{node.content?.map((child) => child.text ?? "").join("") ?? ""}</code>
        </pre>
      )
    case "table": {
      const rows = (node.content ?? []).filter((child) => child.type === "tableRow")
      let splitIndex = 0
      while (splitIndex < rows.length && isHeaderOnlyRow(rows[splitIndex])) {
        splitIndex += 1
      }
      const headRows = rows.slice(0, splitIndex)
      const bodyRows = rows.slice(splitIndex)
      return (
        <div
          key={key}
          tabIndex={0}
          role="region"
          aria-label="Bảng nội dung"
          className="rich-table-scroll my-3 max-w-full overflow-x-auto rounded-lg border border-border bg-surface"
        >
          <table className="w-full border-collapse text-left text-sm [&_p]:mb-0">
            {headRows.length > 0 && (
              <thead className="bg-muted/50">
                {headRows.map((row, rIdx) =>
                  renderRichDocNodeWithBlanks(row, ctx, `${key}-h-${rIdx}`)
                )}
              </thead>
            )}
            {bodyRows.length > 0 && (
              <tbody>
                {bodyRows.map((row, rIdx) =>
                  renderRichDocNodeWithBlanks(row, ctx, `${key}-b-${rIdx}`)
                )}
              </tbody>
            )}
          </table>
        </div>
      )
    }
    case "tableRow":
      return <tr key={key}>{children}</tr>
    case "tableHeader": {
      const colSpan = positiveSpan(node.attrs?.colspan)
      const rowSpan = positiveSpan(node.attrs?.rowspan)
      const style = textAlignStyle(node.attrs?.align ?? node.attrs?.textAlign)
      return (
        <th
          key={key}
          colSpan={colSpan}
          rowSpan={rowSpan}
          style={style}
          className="border border-border px-3 py-2 font-semibold text-foreground align-top"
        >
          {children}
        </th>
      )
    }
    case "tableCell": {
      const colSpan = positiveSpan(node.attrs?.colspan)
      const rowSpan = positiveSpan(node.attrs?.rowspan)
      const style = textAlignStyle(node.attrs?.align ?? node.attrs?.textAlign)
      return (
        <td
          key={key}
          colSpan={colSpan}
          rowSpan={rowSpan}
          style={style}
          className="border border-border px-3 py-2 align-top"
        >
          {children}
        </td>
      )
    }
    case "image": {
      const mediaId =
        typeof node.attrs?.mediaId === "string" ? node.attrs.mediaId : ""
      const signedUrl = mediaId ? ctx.richMedia?.[mediaId] : undefined
      const alt =
        typeof node.attrs?.alt === "string" && node.attrs.alt.trim()
          ? node.attrs.alt
          : "Hình ảnh minh hoạ"
      const caption =
        typeof node.attrs?.caption === "string" && node.attrs.caption.trim()
          ? node.attrs.caption
          : null
      const widthPct = clampWidthPct(node.attrs?.widthPct) ?? 100

      if (!signedUrl) {
        return (
          <div
            key={key}
            className="my-3 flex items-center gap-2 rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground"
          >
            Hình ảnh chưa sẵn sàng
          </div>
        )
      }

      return (
        <figure
          key={key}
          className="my-3 mx-auto max-w-full"
          style={{ width: `${widthPct}%` }}
        >
          <ExamImage
            src={signedUrl}
            alt={alt}
            zoomable
            className="w-full rounded-lg border border-border"
          />
          {caption && (
            <figcaption className="mt-1.5 text-center text-xs text-muted-foreground">
              {caption}
            </figcaption>
          )}
        </figure>
      )
    }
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
  richMedia,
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
  richMedia?: Record<string, string>
}) {
  const resolvedRichMedia = useRichMedia(richMedia)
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
    richMedia: resolvedRichMedia,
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
