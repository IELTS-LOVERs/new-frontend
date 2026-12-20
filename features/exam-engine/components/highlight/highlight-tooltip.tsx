"use client"

import { IconBook, IconHighlight, IconNote } from "@tabler/icons-react"
import { useInlineLookupOptional } from "@/features/dictionary/components/inline-lookup-provider"
import { extractContextSentence } from "@/features/dictionary/hooks/use-text-selection-lookup"
import {
  POPOVER_ATTR,
  anchoredStyle,
  type TooltipState,
} from "./highlight-context"

function readSelectionContextSentence(selectedText: string): string {
  if (typeof window === "undefined") return selectedText
  const sel = window.getSelection()
  if (!sel || sel.rangeCount === 0) return selectedText
  const range = sel.getRangeAt(0)
  const container = range.commonAncestorContainer
  const el =
    container instanceof HTMLElement ? container : container.parentElement
  const blockText =
    el?.closest("p, li, td, th, blockquote, h1, h2, h3, h4, div")?.textContent ??
    ""
  return extractContextSentence(blockText, selectedText) ?? selectedText
}

export function HighlightTooltip({
  tooltip,
  onAddNote,
  onHighlight,
  onDismissTooltip,
}: {
  tooltip: TooltipState
  onAddNote: () => void
  onDismissTooltip?: () => void
  onHighlight: () => void
}) {
  const inlineLookup = useInlineLookupOptional()
  const isTouchOrNarrow =
    typeof window !== "undefined" &&
    (window.matchMedia?.("(pointer: coarse)").matches || window.innerWidth < 768)

  const handleLookup = () => {
    if (!inlineLookup?.enabled) return
    const contextSentence = readSelectionContextSentence(tooltip.text)
    inlineLookup.openLookup({
      text: tooltip.text,
      contextSentence,
      rect: tooltip.rect,
    })
    onDismissTooltip?.()
  }

  return (
    <div
      {...{ [POPOVER_ATTR]: "" }}
      style={anchoredStyle(tooltip.rect, isTouchOrNarrow ? "below" : "above")}
      className="fixed z-50 flex items-center gap-1 rounded-lg border border-border bg-popover p-1 shadow-[var(--elevation-popover)] animate-in fade-in-0 zoom-in-95"
    >
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={onAddNote}
        className="flex min-h-9 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted md:min-h-0 md:px-2.5"
      >
        <IconNote size={14} className="text-foreground" />
        <span>Ghi chú</span>
      </button>
      <span className="h-4 w-px bg-border" />
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={onHighlight}
        className="flex min-h-9 items-center gap-1.5 rounded-md bg-[var(--exam-mark-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--exam-mark-fg)] transition-opacity hover:opacity-90 md:min-h-0 md:px-2.5"
      >
        <IconHighlight size={14} className="text-[var(--exam-mark-fg)]" />
        <span>Đánh dấu</span>
      </button>
      {inlineLookup?.enabled && (
        <>
          <span className="h-4 w-px bg-border" />
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={handleLookup}
            className="flex min-h-9 items-center gap-1.5 rounded-md bg-primary-soft px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft/80 md:min-h-0 md:px-2.5"
          >
            <IconBook size={14} className="text-primary" />
            <span>Tra nghĩa</span>
          </button>
        </>
      )}
    </div>
  )
}
