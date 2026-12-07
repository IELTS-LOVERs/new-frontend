"use client"

import * as React from "react"
import { IconAlertCircle, IconArrowRight, IconMapPinOff } from "@tabler/icons-react"
import { Badge, type BadgeProps } from "@/components/ui/badge"
import {
  AI_WRITING_ERROR_CATEGORY_LABELS,
  type AiWritingErrorCategory,
  type AiWritingErrorItem,
} from "@/lib/api/types"
import { cn } from "@/lib/utils"

export interface WritingErrorOverlayProps {
  essayText: string
  errors: AiWritingErrorItem[]
  selectedIndex?: number | null
  onSelectError?: (index: number | null) => void
  className?: string
}

export const AI_ERROR_CATEGORY_META: Record<
  AiWritingErrorCategory,
  {
    label: string
    badgeVariant: NonNullable<BadgeProps["variant"]>
    highlightVar: string
  }
> = {
  grammar: {
    label: AI_WRITING_ERROR_CATEGORY_LABELS.grammar,
    badgeVariant: "categoryRed",
    highlightVar: "var(--cat-red)",
  },
  vocabulary: {
    label: AI_WRITING_ERROR_CATEGORY_LABELS.vocabulary,
    badgeVariant: "categoryOrange",
    highlightVar: "var(--cat-orange)",
  },
  collocation: {
    label: AI_WRITING_ERROR_CATEGORY_LABELS.collocation,
    badgeVariant: "categoryYellow",
    highlightVar: "var(--cat-yellow)",
  },
  cohesion: {
    label: AI_WRITING_ERROR_CATEGORY_LABELS.cohesion,
    badgeVariant: "categoryBlue",
    highlightVar: "var(--cat-blue)",
  },
  task_response: {
    label: AI_WRITING_ERROR_CATEGORY_LABELS.task_response,
    badgeVariant: "categoryPurple",
    highlightVar: "var(--cat-purple)",
  },
  spelling: {
    label: AI_WRITING_ERROR_CATEGORY_LABELS.spelling,
    badgeVariant: "categoryPink",
    highlightVar: "var(--cat-pink)",
  },
  punctuation: {
    label: AI_WRITING_ERROR_CATEGORY_LABELS.punctuation,
    badgeVariant: "categoryCyan",
    highlightVar: "var(--cat-cyan)",
  },
  register: {
    label: AI_WRITING_ERROR_CATEGORY_LABELS.register,
    badgeVariant: "categoryTeal",
    highlightVar: "var(--cat-teal)",
  },
}

interface IndexedError {
  index: number
  error: AiWritingErrorItem
}

type EssaySegment =
  | { type: "text"; text: string; key: string }
  | { type: "error"; text: string; item: IndexedError; key: string }

function buildEssaySegments(
  essayText: string,
  errors: AiWritingErrorItem[]
): {
  segments: EssaySegment[]
  unlocatedErrors: IndexedError[]
  allIndexed: IndexedError[]
} {
  const allIndexed = errors.map((error, index) => ({ index, error }))
  const locatedCandidates = allIndexed
    .filter(
      ({ error }) =>
        !error.unlocated &&
        typeof error.start === "number" &&
        typeof error.end === "number" &&
        error.start >= 0 &&
        error.end <= essayText.length &&
        error.start < error.end
    )
    .sort((a, b) => (a.error.start as number) - (b.error.start as number))

  const nonOverlapping: IndexedError[] = []
  let cursor = 0
  for (const item of locatedCandidates) {
    const start = item.error.start as number
    const end = item.error.end as number
    if (start >= cursor) {
      nonOverlapping.push(item)
      cursor = end
    }
  }

  const segments: EssaySegment[] = []
  let pos = 0
  for (const item of nonOverlapping) {
    const start = item.error.start as number
    const end = item.error.end as number
    if (start > pos) {
      segments.push({
        type: "text",
        text: essayText.slice(pos, start),
        key: `t-${pos}-${start}`,
      })
    }
    segments.push({
      type: "error",
      text: essayText.slice(start, end),
      item,
      key: `e-${item.index}-${start}-${end}`,
    })
    pos = end
  }
  if (pos < essayText.length) {
    segments.push({
      type: "text",
      text: essayText.slice(pos),
      key: `t-${pos}-${essayText.length}`,
    })
  }

  const unlocatedErrors = allIndexed.filter(
    ({ error }) =>
      error.unlocated ||
      error.start === null ||
      error.end === null ||
      error.start < 0 ||
      error.end > essayText.length ||
      error.start >= error.end
  )

  return { segments, unlocatedErrors, allIndexed }
}

export function WritingErrorOverlay({
  essayText,
  errors,
  selectedIndex: controlledIndex,
  onSelectError,
  className,
}: WritingErrorOverlayProps) {
  const [internalIndex, setInternalIndex] = React.useState<number | null>(null)
  const selectedIndex =
    controlledIndex !== undefined ? controlledIndex : internalIndex

  const handleSelect = React.useCallback(
    (index: number | null) => {
      if (controlledIndex === undefined) {
        setInternalIndex(index)
      }
      onSelectError?.(index)
    },
    [controlledIndex, onSelectError]
  )

  const { segments, unlocatedErrors, allIndexed } = React.useMemo(
    () => buildEssaySegments(essayText, errors),
    [essayText, errors]
  )

  const selectedItem =
    selectedIndex !== null ? errors[selectedIndex] ?? null : null

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-1.5">
        {Object.entries(AI_ERROR_CATEGORY_META).map(([key, meta]) => {
          const count = errors.filter((e) => e.category === key).length
          if (count === 0) return null
          return (
            <Badge key={key} variant={meta.badgeVariant} className="h-5 px-2 text-[11px]">
              {meta.label} ({count})
            </Badge>
          )
        })}
      </div>

      {/* Essay with highlighted spans */}
      <div
        data-testid="writing-error-overlay-essay"
        className="exam-prose rounded-lg border border-border bg-surface p-4 font-serif leading-relaxed whitespace-pre-line text-foreground"
      >
        {segments.length === 0 ? (
          <span className="text-sm text-muted-foreground">
            Chưa có nội dung bài viết.
          </span>
        ) : (
          segments.map((seg) => {
            if (seg.type === "text") {
              return <React.Fragment key={seg.key}>{seg.text}</React.Fragment>
            }
            const { index, error } = seg.item
            const meta =
              AI_ERROR_CATEGORY_META[error.category] ??
              AI_ERROR_CATEGORY_META.grammar
            const isSelected = selectedIndex === index
            return (
              <button
                key={seg.key}
                type="button"
                data-severity={error.severity}
                data-category={error.category}
                aria-pressed={isSelected}
                onClick={() => handleSelect(isSelected ? null : index)}
                style={{
                  backgroundColor: `color-mix(in srgb, ${meta.highlightVar} 58%, transparent)`,
                }}
                className={cn(
                  "inline cursor-pointer rounded-xs px-0.5 text-left font-inherit underline decoration-1 underline-offset-2 transition-all focus-visible:outline-2 focus-visible:outline-primary",
                  error.severity === "major"
                    ? "decoration-[var(--status-error)] font-medium"
                    : "decoration-current/60",
                  isSelected && "ring-2 ring-primary ring-offset-1"
                )}
              >
                {seg.text}
              </button>
            )
          })
        )}
      </div>

      {/* Selected Error Inspector */}
      {selectedItem && (
        <div
          data-testid="writing-error-detail"
          className="flex flex-col gap-2 rounded-lg border border-primary/35 bg-primary-soft/45 p-3 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge
                variant={
                  AI_ERROR_CATEGORY_META[selectedItem.category]?.badgeVariant ??
                  "categoryGray"
                }
              >
                {AI_ERROR_CATEGORY_META[selectedItem.category]?.label ??
                  selectedItem.category}
              </Badge>
              <Badge
                variant={
                  selectedItem.severity === "major" ? "destructive" : "warning"
                }
              >
                {selectedItem.severity === "major" ? "Lỗi nghiêm trọng" : "Lỗi nhẹ"}
              </Badge>
            </div>
            <button
              type="button"
              onClick={() => handleSelect(null)}
              className="text-[11px] font-medium text-muted-foreground hover:text-foreground"
            >
              Đóng
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-serif text-sm">
            <span className="rounded bg-[var(--status-error-muted)]/60 px-1.5 py-0.5 text-[var(--status-error-foreground)] line-through">
              {selectedItem.quote}
            </span>
            {selectedItem.correction && (
              <>
                <IconArrowRight className="size-3.5 text-muted-foreground" aria-hidden />
                <span className="rounded bg-[var(--status-success-muted)]/60 px-1.5 py-0.5 font-medium text-[var(--status-success-foreground)]">
                  {selectedItem.correction}
                </span>
              </>
            )}
          </div>
          <p className="leading-relaxed text-foreground">
            {selectedItem.explanationVi}
          </p>
        </div>
      )}

      {/* Full error list (including unlocated errors clearly flagged) */}
      {allIndexed.length > 0 && (
        <div className="flex flex-col gap-2">
          {unlocatedErrors.length > 0 && (
            <div className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary">
              <IconMapPinOff className="size-3.5 text-muted-foreground" aria-hidden />
              <span>
                Lỗi chưa định vị được vị trí trong bài ({unlocatedErrors.length})
              </span>
            </div>
          )}

          <div className="flex flex-col gap-2">
            {allIndexed.map(({ index, error }) => {
              const isUnlocated = unlocatedErrors.some((u) => u.index === index)
              const meta =
                AI_ERROR_CATEGORY_META[error.category] ??
                AI_ERROR_CATEGORY_META.grammar
              const isSelected = selectedIndex === index
              return (
                <div
                  key={`err-card-${index}`}
                  onClick={() => handleSelect(index)}
                  className={cn(
                    "flex cursor-pointer flex-col gap-1.5 rounded-lg border bg-surface p-2.5 text-xs transition-colors",
                    isSelected
                      ? "border-primary ring-1 ring-primary/25"
                      : "border-border hover:border-border-strong"
                  )}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={meta.badgeVariant} className="h-5 px-1.5 text-[10px]">
                      {meta.label}
                    </Badge>
                    <Badge
                      variant={error.severity === "major" ? "destructive" : "warning"}
                      className="h-5 px-1.5 text-[10px]"
                    >
                      {error.severity === "major" ? "Nghiêm trọng" : "Nhẹ"}
                    </Badge>
                    {isUnlocated && (
                      <Badge variant="neutral" className="h-5 px-1.5 text-[10px]">
                        Chưa định vị
                      </Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 font-serif text-xs">
                    <span className="text-[var(--status-error-foreground)] line-through">
                      {error.quote}
                    </span>
                    {error.correction && (
                      <>
                        <IconArrowRight className="size-3 text-muted-foreground" aria-hidden />
                        <span className="font-medium text-[var(--status-success-foreground)]">
                          {error.correction}
                        </span>
                      </>
                    )}
                  </div>
                  <p className="leading-relaxed text-muted-foreground">
                    {error.explanationVi}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {allIndexed.length === 0 && (
        <div className="flex items-center gap-2 rounded-lg border border-border bg-bg-subtle/40 p-3 text-xs text-muted-foreground">
          <IconAlertCircle className="size-4 shrink-0" aria-hidden />
          <span>AI không phát hiện lỗi đáng kể nào trong phần bài viết này.</span>
        </div>
      )}
    </div>
  )
}
