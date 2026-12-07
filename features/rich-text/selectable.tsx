"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import type { RichDoc, RichTextNodeJSON } from "@/lib/api/types"
import { useHighlights } from "@/features/exam-engine/components/highlight-layer"
import {
  HL_ITEM_ATTR,
  HL_TARGET_ATTR,
  splitTextByHighlights,
  type ExamHighlightItem,
} from "@/features/exam-engine/lib/highlight"
import {
  splitTextByVocabWords,
  type VocabMatchTarget,
} from "@/features/lesson-flow/lib/vocab-decorate"
import { applyMarks } from "./render"
import { blockStyle, clampWidthPct, textAlignStyle } from "./style-utils"

const EMPTY_ITEMS: ExamHighlightItem[] = []

function isHeaderOnlyRow(row: RichTextNodeJSON): boolean {
  const cells = row.content ?? []
  return cells.length > 0 && cells.every((cell) => cell.type === "tableHeader")
}

function positiveSpan(value: unknown): number | undefined {
  const num = Number(value)
  return Number.isInteger(num) && num > 1 ? num : undefined
}

/**
 * Renders a rich document on the exam screen while keeping the character
 * offsets used by the highlight/note engine. Offsets are threaded over the
 * visible text only (same convention as `walkRichDocText(doc, SELECTABLE_WALK_OPTS)`
 * and `getSelectionOffsets`, which uses `Range.toString()`).
 *
 * CRITICAL (Invariant I1): `image` nodes MUST emit ZERO DOM text nodes inside
 * `[data-hl-target]` (metadata lives only on `alt`/`title`/`aria-label`).
 */
export function SelectableRichDoc({
  targetId,
  doc,
  richMedia,
  className,
  vocabCards,
  onVocabCardClick,
}: {
  targetId: string
  doc: RichDoc | null | undefined
  richMedia?: Record<string, string>
  className?: string
  vocabCards?: VocabMatchTarget[]
  onVocabCardClick?: (cardId: string) => void
}) {
  const api = useHighlights()
  const items = api ? api.itemsFor(targetId) : EMPTY_ITEMS

  const renderVocabDecorated = (
    text: string,
    marks: RichTextNodeJSON["marks"],
    keyPrefix: string
  ): React.ReactNode => {
    if (!vocabCards || vocabCards.length === 0) {
      return applyMarks(text, marks)
    }
    const vocabSegments = splitTextByVocabWords(text, vocabCards)
    if (vocabSegments.length === 1 && !vocabSegments[0].cardId) {
      return applyMarks(text, marks)
    }
    return vocabSegments.map((sub, subIdx) => {
      const marked = applyMarks(sub.text, marks)
      if (!sub.cardId) {
        return <React.Fragment key={`${keyPrefix}-v-${subIdx}`}>{marked}</React.Fragment>
      }
      const cardId = sub.cardId
      return (
        <span
          key={`${keyPrefix}-v-${subIdx}`}
          data-vocab-card-id={cardId}
          role="button"
          tabIndex={0}
          onClick={(e) => {
            const sel = typeof window !== "undefined" ? window.getSelection() : null
            if (sel && !sel.isCollapsed && sel.toString().trim().length > 0) {
              return
            }
            e.stopPropagation()
            onVocabCardClick?.(cardId)
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              onVocabCardClick?.(cardId)
            }
          }}
          className="cursor-pointer underline decoration-primary/60 decoration-dotted underline-offset-4 hover:bg-primary-soft/60"
        >
          {marked}
        </span>
      )
    })
  }

  const renderLeaf = (
    value: string,
    start: number,
    marks: RichTextNodeJSON["marks"]
  ): React.ReactNode[] => {
    if (!value) return []
    const leafEnd = start + value.length
    const relative = items
      .filter((item) => item.start < leafEnd && item.end > start)
      .map((item) => ({
        ...item,
        start: Math.max(0, item.start - start),
        end: Math.min(value.length, item.end - start),
      }))
    const segments = splitTextByHighlights(value, relative)

    return segments.map((segment, index) => {
      const content = renderVocabDecorated(segment.text, marks, `leaf-${start}-${index}`)
      if (!segment.item) {
        return (
          <React.Fragment key={`leaf-${start}-${index}`}>
            {content}
          </React.Fragment>
        )
      }
      return (
        <mark
          key={`leaf-${start}-${index}`}
          {...{ [HL_ITEM_ATTR]: segment.item.id }}
          title={
            segment.item.note
              ? `Ghi chú: ${segment.item.note}`
              : "Bấm để thêm ghi chú"
          }
          className={cn(
            "cursor-pointer rounded bg-amber-200 px-0.5 font-medium text-stone-900 transition-colors",
            "hover:bg-amber-300 dark:bg-amber-400/70 dark:text-stone-950 dark:hover:bg-amber-400/90",
            segment.item.note &&
              "exam-highlight-note underline decoration-amber-600 decoration-dotted underline-offset-2"
          )}
        >
          {content}
        </mark>
      )
    })
  }

  const renderNodes = (
    nodes: RichTextNodeJSON[],
    keyPrefix: string,
    startOffset: number
  ): { nodes: React.ReactNode[]; offset: number } =>
    nodes.reduce(
      (acc, node, index) => {
        const key = `${keyPrefix}-${index}`
        if (node.type === "text") {
          const text = node.text ?? ""
          return {
            offset: acc.offset + text.length,
            nodes: [
              ...acc.nodes,
              <React.Fragment key={key}>
                {renderLeaf(text, acc.offset, node.marks)}
              </React.Fragment>,
            ],
          }
        }
        if (node.type === "hardBreak") {
          return { offset: acc.offset, nodes: [...acc.nodes, <br key={key} />] }
        }
        if (node.type === "horizontalRule") {
          return { offset: acc.offset, nodes: [...acc.nodes, <hr key={key} />] }
        }
        if (node.type === "image") {
          // Zero DOM text nodes emitted inside [data-hl-target] (Invariant I1).
          const mediaId =
            typeof node.attrs?.mediaId === "string" ? node.attrs.mediaId : ""
          const signedUrl = mediaId ? richMedia?.[mediaId] : undefined
          if (!signedUrl) {
            return { offset: acc.offset, nodes: acc.nodes }
          }
          const alt =
            typeof node.attrs?.alt === "string" && node.attrs.alt.trim()
              ? node.attrs.alt
              : "Hình ảnh minh hoạ"
          const caption =
            typeof node.attrs?.caption === "string" && node.attrs.caption.trim()
              ? node.attrs.caption
              : undefined
          const widthPct = clampWidthPct(node.attrs?.widthPct) ?? 100
          const label = caption ? `${alt} — ${caption}` : alt
          return {
            offset: acc.offset,
            nodes: [
              ...acc.nodes,
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={key}
                src={signedUrl}
                alt={alt}
                title={label}
                aria-label={label}
                loading="lazy"
                className="my-3 mx-auto block max-w-full rounded-lg border border-border"
                style={{ width: `${widthPct}%` }}
              />,
            ],
          }
        }

        if (node.type === "table") {
          const rows = (node.content ?? []).filter((c) => c.type === "tableRow")
          let splitIndex = 0
          while (splitIndex < rows.length && isHeaderOnlyRow(rows[splitIndex])) {
            splitIndex += 1
          }
          const headResult = renderNodes(rows.slice(0, splitIndex), `${key}-h`, acc.offset)
          const bodyResult = renderNodes(rows.slice(splitIndex), `${key}-b`, headResult.offset)
          const renderedTable = (
            <div
              key={key}
              tabIndex={0}
              role="region"
              aria-label="Bảng nội dung"
              className="rich-table-scroll my-3 max-w-full overflow-x-auto rounded-lg border border-border bg-surface"
            >
              <table className="w-full border-collapse text-left text-sm [&_p]:mb-0">
                {headResult.nodes.length > 0 && (
                  <thead className="bg-muted/50">{headResult.nodes}</thead>
                )}
                {bodyResult.nodes.length > 0 && <tbody>{bodyResult.nodes}</tbody>}
              </table>
            </div>
          )
          return {
            offset: bodyResult.offset,
            nodes: [...acc.nodes, renderedTable],
          }
        }

        const child = renderNodes(node.content ?? [], key, acc.offset)

        let rendered: React.ReactNode
        switch (node.type) {
          case "paragraph":
            rendered = (
              <p key={key} style={blockStyle(node.attrs)}>
                {child.nodes.length > 0 ? child.nodes : <br />}
              </p>
            )
            break
          case "heading": {
            const rawLevel = Number(node.attrs?.level ?? 1)
            const level = Math.min(
              3,
              Math.max(1, Number.isFinite(rawLevel) ? rawLevel : 1)
            )
            rendered = React.createElement(
              `h${level}`,
              { key, style: blockStyle(node.attrs) },
              ...child.nodes
            )
            break
          }
          case "bulletList":
            rendered = <ul key={key}>{child.nodes}</ul>
            break
          case "orderedList": {
            const start = Number(node.attrs?.start)
            rendered = (
              <ol
                key={key}
                start={Number.isFinite(start) && start !== 1 ? start : undefined}
              >
                {child.nodes}
              </ol>
            )
            break
          }
          case "listItem":
            rendered = <li key={key}>{child.nodes}</li>
            break
          case "blockquote":
            rendered = <blockquote key={key}>{child.nodes}</blockquote>
            break
          case "codeBlock":
            rendered = (
              <pre key={key}>
                <code>{child.nodes}</code>
              </pre>
            )
            break
          case "tableRow":
            rendered = <tr key={key}>{child.nodes}</tr>
            break
          case "tableHeader": {
            const colSpan = positiveSpan(node.attrs?.colspan)
            const rowSpan = positiveSpan(node.attrs?.rowspan)
            const style = textAlignStyle(node.attrs?.align ?? node.attrs?.textAlign)
            rendered = (
              <th
                key={key}
                colSpan={colSpan}
                rowSpan={rowSpan}
                style={style}
                className="border border-border px-3 py-2 font-semibold text-foreground align-top"
              >
                {child.nodes}
              </th>
            )
            break
          }
          case "tableCell": {
            const colSpan = positiveSpan(node.attrs?.colspan)
            const rowSpan = positiveSpan(node.attrs?.rowspan)
            const style = textAlignStyle(node.attrs?.align ?? node.attrs?.textAlign)
            rendered = (
              <td
                key={key}
                colSpan={colSpan}
                rowSpan={rowSpan}
                style={style}
                className="border border-border px-3 py-2 align-top"
              >
                {child.nodes}
              </td>
            )
            break
          }
          default:
            rendered = <React.Fragment key={key}>{child.nodes}</React.Fragment>
        }

        return { offset: child.offset, nodes: [...acc.nodes, rendered] }
      },
      { nodes: [] as React.ReactNode[], offset: startOffset }
    )

  if (!doc) return null

  const rendered = renderNodes(doc.content ?? [], targetId, 0)

  return (
    <div
      {...{ [HL_TARGET_ATTR]: targetId }}
      className={cn("exam-prose", className)}
    >
      {rendered.nodes}
    </div>
  )
}
