"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

export interface WordRangeMeterProps {
  wordCount: number
  minWords: number
  maxWords: number
  className?: string
}

export function WordRangeMeter({
  wordCount,
  minWords,
  maxWords,
  className,
}: WordRangeMeterProps) {
  const zone: "under" | "in_range" | "over" =
    wordCount < minWords
      ? "under"
      : wordCount <= maxWords
        ? "in_range"
        : "over"

  const pct =
    maxWords > 0
      ? Math.min(100, Math.round((wordCount / maxWords) * 100))
      : 0

  const statusText =
    zone === "under"
      ? `Cần thêm ${minWords - wordCount} từ`
      : zone === "in_range"
        ? "Đạt độ dài mục tiêu"
        : `Vượt ${wordCount - maxWords} từ`

  const barColorClass =
    zone === "under"
      ? "bg-[var(--status-warning)]"
      : zone === "in_range"
        ? "bg-[var(--status-success)]"
        : "bg-[var(--status-error)]"

  const textColorClass =
    zone === "under"
      ? "text-[var(--status-warning-foreground)]"
      : zone === "in_range"
        ? "text-[var(--status-success-foreground)]"
        : "text-[var(--status-error-foreground)]"

  return (
    <div
      data-testid="word-range-meter"
      data-zone={zone}
      className={cn("flex flex-col gap-1.5", className)}
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <span
          data-testid="summary-word-count"
          className="font-mono font-semibold tabular-nums text-foreground"
        >
          {wordCount} / {minWords}–{maxWords} từ
        </span>
        <span className={cn("font-medium", textColorClass)}>{statusText}</span>
      </div>

      <div className="relative h-2 w-full overflow-hidden rounded-sm bg-muted">
        <div
          className={cn("h-full transition-all duration-200", barColorClass)}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
