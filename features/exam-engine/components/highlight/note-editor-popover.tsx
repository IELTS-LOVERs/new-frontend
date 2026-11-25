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

  return (
    <div
      {...{ [POPOVER_ATTR]: "" }}
      style={{ ...style, width: POPOVER_WIDTH }}
      className="fixed z-50 space-y-2.5 rounded-xl border border-border bg-popover p-3.5 shadow-2xl animate-in fade-in-0 zoom-in-95"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
          <IconNote size={14} className="text-amber-600 dark:text-amber-400" />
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
      <p className="rounded-md border-l-2 border-amber-400 bg-amber-50/80 p-2 text-[11px] leading-snug text-stone-800 dark:bg-amber-400/20 dark:text-amber-100">
        “{item.text.length > 120 ? `${item.text.slice(0, 120)}…` : item.text}”
      </p>
      <Textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        autoFocus
        placeholder="Nhập ghi chú của bạn..."
        className="min-h-20 resize-none text-xs"
      />
      <div className="flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onDelete}
          className="h-7 gap-1 px-2 text-xs text-destructive hover:text-destructive"
        >
          <IconTrash size={13} />
          <span>Xóa highlight</span>
        </Button>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="h-7 px-2.5 text-xs"
          >
            Hủy
          </Button>
          <Button
            type="button"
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
