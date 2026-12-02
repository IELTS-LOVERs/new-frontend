"use client"

import * as React from "react"
import type {
  ExamHighlightItem,
  RectLike,
} from "@/features/exam-engine/lib/highlight"

/** Marks a floating popover so outside-clicks / re-selection can ignore it. */
export const POPOVER_ATTR = "data-hl-popover"

export const POPOVER_WIDTH = 320

export const EMPTY_ITEMS: ExamHighlightItem[] = []

export type SelectionRect = RectLike

export interface TooltipState {
  targetId: string
  start: number
  end: number
  text: string
  rect: SelectionRect
}

export interface EditorState {
  item: ExamHighlightItem
  style: React.CSSProperties
}

export interface HighlightApi {
  sectionIndex: number
  /** True when the exam disables text selection / highlighting. */
  disabled: boolean
  /** Highlights belonging to the current section (all targets). */
  sectionItems: ExamHighlightItem[]
  /** Highlights that carry a non-empty note in the current section. */
  sectionNotes: ExamHighlightItem[]
  itemsFor: (targetId: string) => ExamHighlightItem[]
  addHighlight: (input: {
    targetId: string
    start: number
    end: number
    text: string
    note?: string
  }) => ExamHighlightItem
  updateNote: (id: string, note: string) => void
  removeItem: (id: string) => void
  clearSection: () => void
  isNotesOpen: boolean
  setIsNotesOpen: (open: boolean) => void
  openNotes: () => void
  closeNotes: () => void
  focusHighlight: (id: string) => void
}

export const HighlightContext = React.createContext<HighlightApi | null>(null)

/**
 * Access the highlight engine. Returns `null` when rendered outside a
 * `<HighlightLayer>` so shared renderers (e.g. Listening) degrade to plain
 * text without any highlighting behaviour.
 */
export function useHighlights(): HighlightApi | null {
  return React.useContext(HighlightContext)
}

/** Position a popover above a rect, flipping below when close to top edge or on mobile touch. */
export function anchoredStyle(
  rect: SelectionRect,
  prefer: "above" | "below" = "above"
): React.CSSProperties {
  const viewportWidth =
    typeof window === "undefined" ? 1440 : window.innerWidth
  const viewportHeight =
    typeof window === "undefined" ? 900 : window.innerHeight
  const center = rect.left + rect.width / 2
  const left = Math.min(
    Math.max(center, POPOVER_WIDTH / 2 + 8),
    viewportWidth - POPOVER_WIDTH / 2 - 8
  )
  const canPlaceBelow = rect.bottom + 64 < viewportHeight
  const below = prefer === "below" ? canPlaceBelow : rect.top < 72
  return below
    ? { left, top: Math.min(rect.bottom + 10, viewportHeight - 64), transform: "translateX(-50%)" }
    : { left, top: Math.max(rect.top - 10, 56), transform: "translate(-50%, -100%)" }
}

const FLASH_CLASSES = [
  "animate-pulse",
  "ring-2",
  "ring-primary",
  "ring-offset-2",
  "rounded-sm",
] as const

export function flashHighlightElement(el: HTMLElement, durationMs = 1200): void {
  if (typeof window === "undefined") return
  el.classList.add(...FLASH_CLASSES)
  window.setTimeout(() => {
    el.classList.remove(...FLASH_CLASSES)
  }, durationMs)
}
