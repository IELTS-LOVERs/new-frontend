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
      className="fixed z-50 flex items-center gap-1 rounded-xl border border-border bg-popover p-1 shadow-xl animate-in fade-in-0 zoom-in-95"
    >
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onAddNote}
        className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
      >
        <IconNote size={14} className="text-foreground" />
        <span>Ghi chú</span>
      </button>
      <span className="h-4 w-px bg-border" />
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onHighlight}
        className="flex items-center gap-1.5 rounded-lg bg-amber-400/90 px-2.5 py-1.5 text-xs font-semibold text-stone-900 transition-colors hover:bg-amber-400"
      >
        <IconHighlight size={14} className="text-stone-900" />
        <span>Đánh dấu</span>
      </button>
    </div>
  )
}
