"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import {
  HL_ITEM_ATTR,
  HL_TARGET_ATTR,
} from "@/features/exam-engine/lib/highlight"
import {
  parseRichText,
  type RichTextMark,
  type RichTextNode,
} from "@/features/exam-engine/lib/rich-text"
import { EMPTY_ITEMS, useHighlights } from "./highlight-context"

const MARK_CLASS: Record<RichTextMark, string> = {
  strong: "font-semibold",
  em: "italic",
  mark: "rounded bg-amber-200/80 px-0.5 text-inherit dark:bg-amber-400/30",
  del: "line-through",
}

/**
 * Renders `text` with the highlights registered for `targetId` wrapped in
 * `<mark>`. The root element carries `data-hl-target` so DOM selections can be
 * converted back to character offsets.
 */
export function SelectableHighlightedText({
  targetId,
  text,
  className,
}: {
  targetId: string
  text: string
  className?: string
}) {
  const api = useHighlights()
  const items = api ? api.itemsFor(targetId) : EMPTY_ITEMS

  const renderHighlightedLeaf = (
    value: string,
    start: number
  ): React.ReactNode => {
    const leafEnd = start + value.length
    const relevant = items
      .filter((item) => item.start < leafEnd && item.end > start)
      .slice()
      .sort((a, b) => a.start - b.start || a.end - b.end)

    if (relevant.length === 0) return value

    const nodes: React.ReactNode[] = []
    let cursor = 0

    for (const item of relevant) {
      const from = Math.max(0, item.start - start)
      const to = Math.min(value.length, item.end - start)
      if (to <= cursor) continue
      if (from > cursor) nodes.push(value.slice(cursor, from))
      nodes.push(
        <mark
          key={`${item.id}-${start}-${from}`}
          {...{ [HL_ITEM_ATTR]: item.id }}
          title={item.note ? `Ghi chú: ${item.note}` : "Bấm để thêm ghi chú"}
          className={cn(
            "cursor-pointer rounded bg-amber-200 px-0.5 font-medium text-stone-900 transition-colors",
            "hover:bg-amber-300 dark:bg-amber-400/70 dark:text-stone-950 dark:hover:bg-amber-400/90",
            item.note &&
              "exam-highlight-note underline decoration-amber-600 decoration-dotted underline-offset-2"
          )}
        >
          {value.slice(Math.max(cursor, from), to)}
        </mark>
      )
      cursor = to
    }

    if (cursor < value.length) nodes.push(value.slice(cursor))
    return <React.Fragment key={`leaf-${start}`}>{nodes}</React.Fragment>
  }

  // Walk the formatted tree while keeping a running offset over the *visible*
  // text (formatting markers are not part of the DOM). The offset is threaded
  // through the reduce accumulator so rendering stays side-effect free.
  const renderNodes = (
    nodes: RichTextNode[],
    keyPrefix: string,
    startOffset: number
  ): { nodes: React.ReactNode[]; offset: number } =>
    nodes.reduce(
      (acc, node, index) => {
        const key = `${keyPrefix}-${index}`
        if (node.type === "text") {
          const start = acc.offset
          return {
            offset: acc.offset + node.value.length,
            nodes: [
              ...acc.nodes,
              <React.Fragment key={key}>
                {renderHighlightedLeaf(node.value, start)}
              </React.Fragment>,
            ],
          }
        }

        const child = renderNodes(node.children, key, acc.offset)
        const rendered =
          node.type === "strong" ? (
            <strong key={key} className={MARK_CLASS.strong}>
              {child.nodes}
            </strong>
          ) : node.type === "em" ? (
            <em key={key} className={MARK_CLASS.em}>
              {child.nodes}
            </em>
          ) : node.type === "mark" ? (
            <mark key={key} className={MARK_CLASS.mark}>
              {child.nodes}
            </mark>
          ) : (
            <del key={key} className={MARK_CLASS.del}>
              {child.nodes}
            </del>
          )

        return {
          offset: child.offset,
          nodes: [...acc.nodes, rendered],
        }
      },
      { nodes: [] as React.ReactNode[], offset: startOffset }
    )

  return (
    <span {...{ [HL_TARGET_ATTR]: targetId }} className={className}>
      {renderNodes(parseRichText(text), targetId, 0).nodes}
    </span>
  )
}
