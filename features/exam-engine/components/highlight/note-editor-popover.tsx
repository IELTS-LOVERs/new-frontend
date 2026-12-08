"use client"

import * as React from "react"
import { IconNote, IconTrash, IconX } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import type { ExamHighlightItem } from "@/features/exam-engine/lib/highlight"
import { POPOVER_ATTR, POPOVER_WIDTH } from "./highlight-context"

export function NoteEditorPopover({
  item,
  style,
  onSave,
  onDelete,
  onClose,
}: {
  item: ExamHighlightItem
  style: React.CSSProperties
  onSave: (note: string) => void
  onDelete: () => void
  onClose: () => void
}) {
  const [draft, setDraft] = React.useState(item.note ?? "")
  const trimmedExcerpt = item.text.trim()
  const excerpt =
    trimmedExcerpt.length > 130
      ? `${trimmedExcerpt.slice(0, 130)}…`
      : trimmedExcerpt

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault()
      onSave(draft)
    } else if (e.key === "Escape") {
      e.preventDefault()
      onClose()
    }
  }

  return (
    <div
      {...{ [POPOVER_ATTR]: "" }}
      style={{ ...style, width: POPOVER_WIDTH }}
      className="fixed z-50 overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-[var(--elevation-popover)] animate-in fade-in-0 zoom-in-95"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/70 px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
          <IconNote
            className="size-4 shrink-0 text-[var(--brand-accent)]"
            aria-hidden
          />
          <span>Ghi chú</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label="Đóng"
        >
          <IconX size={14} />
        </button>
      </div>

      {/* Body */}
      <div className="space-y-2.5 p-3.5">
        <p className="rounded-lg border border-[var(--pending-border)] bg-[var(--pending-bg)] px-2.5 py-2 text-[11.5px] leading-relaxed text-text-secondary italic">
          “{excerpt}”
        </p>

        <Textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          autoFocus
          placeholder="Nhập ghi chú của bạn..."
          className="min-h-20 resize-none rounded-lg text-xs leading-relaxed"
        />
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between gap-2 border-t border-border/70 bg-bg-subtle/50 px-3.5 py-2.5">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onDelete}
          className="h-7 gap-1 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          <IconTrash size={13} aria-hidden />
          <span>Xóa highlight</span>
        </Button>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-7 px-2.5 text-xs"
          >
            Hủy
          </Button>
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={() => onSave(draft)}
            className="h-7 px-3 text-xs font-semibold"
          >
            Lưu
          </Button>
        </div>
      </div>
    </div>
  )
}
