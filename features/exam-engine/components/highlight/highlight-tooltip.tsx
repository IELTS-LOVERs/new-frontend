"use client"

import { IconHighlight, IconNote } from "@tabler/icons-react"
import {
  POPOVER_ATTR,
  anchoredStyle,
  type TooltipState,
} from "./highlight-context"

export function HighlightTooltip({
  tooltip,
  onAddNote,
  onHighlight,
}: {
  tooltip: TooltipState
  onAddNote: () => void
  onHighlight: () => void
}) {
  return (
    <div
      {...{ [POPOVER_ATTR]: "" }}
      style={anchoredStyle(tooltip.rect)}
      className="fixed z-50 flex items-center gap-1 rounded-lg border border-border bg-popover p-1 shadow-[var(--elevation-popover)] animate-in fade-in-0 zoom-in-95"
    >
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onAddNote}
        className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
      >
        <IconNote size={14} className="text-foreground" />
        <span>Ghi chú</span>
      </button>
      <span className="h-4 w-px bg-border" />
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onHighlight}
        className="flex items-center gap-1.5 rounded-md bg-[var(--exam-mark-bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--exam-mark-fg)] transition-opacity hover:opacity-90"
      >
        <IconHighlight size={14} className="text-[var(--exam-mark-fg)]" />
        <span>Đánh dấu</span>
      </button>
    </div>
  )
}
