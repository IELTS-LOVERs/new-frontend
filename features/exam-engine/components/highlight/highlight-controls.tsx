"use client"

import { IconNote, IconTrash } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useHighlights } from "./highlight-context"

/** Header controls: "Ghi chú (n)" tab button + "Xóa highlight (n)" button. */
export function HighlightControls({
  className,
  hideNotesOnMobile = false,
}: {
  className?: string
  hideNotesOnMobile?: boolean
}) {
  const api = useHighlights()
  if (!api || api.disabled) return null

  const totalHighlights = api.sectionItems.length
  const totalNotes = api.sectionNotes.length

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <Button
        size="sm"
        variant="outline"
        onClick={api.openNotes}
        aria-label={totalNotes > 0 ? `Ghi chú (${totalNotes})` : "Ghi chú"}
        className={cn(
          "min-h-11 gap-1.5 rounded-lg px-2.5 text-xs transition-colors md:min-h-7 md:h-7",
          hideNotesOnMobile && "hidden md:inline-flex",
          totalNotes > 0
            ? "border-primary/30 bg-primary-soft/60 font-medium text-primary hover:bg-primary-soft"
            : "text-foreground"
        )}
      >
        <IconNote
          className={cn(
            "size-3.5 shrink-0",
            totalNotes > 0 ? "text-primary" : "text-[var(--brand-accent)]"
          )}
          aria-hidden
        />
        <span>Ghi chú</span>
        {totalNotes > 0 && (
          <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 font-mono text-[10px] font-semibold tabular-nums text-primary-foreground">
            {totalNotes}
          </span>
        )}
      </Button>

      {totalHighlights > 0 && (
        <Button
          size="sm"
          variant="ghost"
          onClick={api.clearSection}
          className="min-h-11 gap-1.5 rounded-lg px-2 text-xs tabular-nums text-muted-foreground hover:bg-destructive/10 hover:text-destructive md:min-h-7 md:h-7"
        >
          <IconTrash size={13} aria-hidden />
          <span>Xóa highlight ({totalHighlights})</span>
        </Button>
      )}
    </div>
  )
}
