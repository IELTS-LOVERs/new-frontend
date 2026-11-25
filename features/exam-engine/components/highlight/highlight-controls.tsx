"use client"

import { IconNote, IconTrash } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useHighlights } from "./highlight-context"

/** Header controls: "Ghi chú (n)" tab button + "Xóa highlight (n)" button. */
export function HighlightControls({ className }: { className?: string }) {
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
        className={cn(
          "h-7 gap-1.5 px-2.5 text-xs transition-colors",
          totalNotes > 0
            ? "border-amber-400/80 bg-amber-50 font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-500/50 dark:bg-amber-950/40 dark:text-amber-200"
            : "text-foreground"
        )}
      >
        <IconNote
          size={14}
          className={
            totalNotes > 0
              ? "text-amber-700 dark:text-amber-300"
              : "text-muted-foreground"
          }
        />
        <span>Ghi chú</span>
        {totalNotes > 0 && (
          <span className="py-0.2 rounded-full bg-amber-200 px-1.5 font-mono text-[10px] font-bold text-amber-900 dark:bg-amber-400/30 dark:text-amber-100">
            {totalNotes}
          </span>
        )}
      </Button>

      {totalHighlights > 0 && (
        <Button
          size="sm"
          variant="outline"
          onClick={api.clearSection}
          className="h-7 gap-1.5 px-2 text-xs text-muted-foreground hover:text-destructive"
        >
          <IconTrash size={13} />
          <span>Xóa highlight ({totalHighlights})</span>
        </Button>
      )}
    </div>
  )
}
