"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import {
  formatIntervalLabelVi,
  previewNextIntervals,
  type SrsState,
} from "@/features/vocabulary/lib/sm2"
import type { SrsRatingQuality, VocabularyItemDto } from "@/lib/api/types"
import { cn } from "@/lib/utils"

interface RatingOption {
  keyShortcut: "1" | "2" | "3" | "4"
  quality: SrsRatingQuality
  label: string
  toneClass: string
}

const RATING_OPTIONS: readonly RatingOption[] = [
  {
    keyShortcut: "1",
    quality: 1,
    label: "Quên",
    toneClass:
      "border-[var(--danger-border)] bg-status-error-muted/60 text-status-error-foreground hover:bg-status-error-muted",
  },
  {
    keyShortcut: "2",
    quality: 3,
    label: "Khó",
    toneClass:
      "border-[var(--warning-border)] bg-status-warning-muted/60 text-status-warning-foreground hover:bg-status-warning-muted",
  },
  {
    keyShortcut: "3",
    quality: 4,
    label: "Nhớ",
    toneClass:
      "border-[var(--info-border)] bg-[var(--info-bg)] text-[var(--info)] hover:bg-primary-soft",
  },
  {
    keyShortcut: "4",
    quality: 5,
    label: "Dễ",
    toneClass:
      "border-[var(--success-border)] bg-status-success-muted/70 text-status-success-foreground hover:bg-status-success-muted",
  },
]

function isTypingElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  )
}

export interface ReviewRatingBarProps {
  item: VocabularyItemDto
  disabled?: boolean
  isPending?: boolean
  onRate: (quality: SrsRatingQuality) => void
  className?: string
}

export function ReviewRatingBar({
  item,
  disabled = false,
  isPending = false,
  onRate,
  className,
}: ReviewRatingBarProps) {
  const onRateRef = React.useRef(onRate)
  React.useLayoutEffect(() => {
    onRateRef.current = onRate
  }, [onRate])

  const intervals = React.useMemo(() => {
    const srsState: SrsState = {
      repetitions: item.srs.repetitions,
      interval: item.srs.interval,
      easeFactor: item.srs.easeFactor,
      nextReviewAt: new Date(item.srs.nextReviewAt),
      lastReviewedAt: item.srs.lastReviewedAt
        ? new Date(item.srs.lastReviewedAt)
        : null,
      lapses: item.srs.lapses,
    }
    return previewNextIntervals(srsState)
  }, [item])

  React.useEffect(() => {
    if (disabled || isPending) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingElement(event.target)) return
      const match = RATING_OPTIONS.find((opt) => opt.keyShortcut === event.key)
      if (!match) return
      event.preventDefault()
      onRateRef.current(match.quality)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [disabled, isPending])

  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-2.5 sm:grid-cols-4",
        disabled && "opacity-50",
        className
      )}
    >
      {RATING_OPTIONS.map((opt) => {
        const preview = intervals[opt.quality]
        const intervalLabel = formatIntervalLabelVi(preview)
        return (
          <Button
            key={opt.quality}
            type="button"
            variant="outline"
            disabled={disabled || isPending}
            onClick={() => onRate(opt.quality)}
            className={cn(
              "h-auto flex-col items-center gap-0.5 py-2.5 px-3 font-medium",
              opt.toneClass
            )}
          >
            <span className="flex items-center gap-1.5 text-sm font-semibold">
              <Kbd className="font-mono text-[10px] opacity-80">
                {opt.keyShortcut}
              </Kbd>
              <span>{opt.label}</span>
            </span>
            <span className="text-[11px] opacity-85 tabular-nums">
              {intervalLabel}
            </span>
          </Button>
        )
      })}
    </div>
  )
}
