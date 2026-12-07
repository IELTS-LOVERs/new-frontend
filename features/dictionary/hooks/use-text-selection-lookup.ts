"use client"

import * as React from "react"

export const DICT_POPUP_ATTR = "data-dict-popup"
export const MAX_SELECTION_CHARS = 500
export const SELECTION_DEBOUNCE_MS = 250

export interface SelectionRectLike {
  left: number
  top: number
  right?: number
  bottom: number
  width: number
  height?: number
}

export interface TextSelectionLookupMatch {
  text: string
  contextSentence?: string
  rect: SelectionRectLike
}

function isEditableElement(node: Node | null): boolean {
  if (!node) return false
  const el =
    node instanceof HTMLElement ? node : node.parentElement
  if (!el) return false
  if (el.isContentEditable) return true
  return Boolean(el.closest("input, textarea, select, [contenteditable='true']"))
}

function isInsideOverlay(node: Node | null): boolean {
  if (!node) return false
  const el =
    node instanceof HTMLElement ? node : node.parentElement
  if (!el) return false
  return Boolean(
    el.closest(`[${DICT_POPUP_ATTR}], [data-hl-popover], [role="dialog"]`)
  )
}

export function extractContextSentence(
  blockText: string,
  selectedText: string
): string | undefined {
  const normalizedBlock = blockText.replace(/\s+/g, " ").trim()
  const needle = selectedText.replace(/\s+/g, " ").trim()
  if (!normalizedBlock || !needle) return undefined

  const sentences = normalizedBlock
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)

  const lowerNeedle = needle.toLowerCase()
  const found = sentences.find((s) => s.toLowerCase().includes(lowerNeedle))
  const candidate = found ?? normalizedBlock
  return candidate.slice(0, 1000)
}

function getBlockContextForRange(
  range: Range,
  container: HTMLElement,
  selectedText: string
): string | undefined {
  const anchorEl =
    range.commonAncestorContainer instanceof HTMLElement
      ? range.commonAncestorContainer
      : range.commonAncestorContainer.parentElement
  const blockEl = anchorEl?.closest(
    "p, li, td, th, blockquote, h1, h2, h3, h4, article, section, div"
  )
  const sourceEl =
    blockEl && container.contains(blockEl) ? blockEl : container
  return extractContextSentence(sourceEl.textContent ?? "", selectedText)
}

function toRectLike(range: Range): SelectionRectLike {
  const rect = range.getBoundingClientRect()
  if (rect.width > 0 || rect.height > 0) {
    return {
      left: rect.left,
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom,
      width: rect.width,
      height: rect.height,
    }
  }
  const clientRect = range.getClientRects()[0]
  if (clientRect) {
    return {
      left: clientRect.left,
      top: clientRect.top,
      right: clientRect.right,
      bottom: clientRect.bottom,
      width: clientRect.width,
      height: clientRect.height,
    }
  }
  return { left: 24, top: 80, right: 24, bottom: 104, width: 0, height: 24 }
}

export interface UseTextSelectionLookupOptions {
  containerRef: React.RefObject<HTMLElement | null>
  enabled: boolean
  debounceMs?: number
  onSelect: (match: TextSelectionLookupMatch) => void
}

export function useTextSelectionLookup({
  containerRef,
  enabled,
  debounceMs = SELECTION_DEBOUNCE_MS,
  onSelect,
}: UseTextSelectionLookupOptions) {
  const onSelectRef = React.useRef(onSelect)
  React.useLayoutEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])

  React.useEffect(() => {
    if (!enabled) return

    let timer: ReturnType<typeof setTimeout> | null = null

    const scheduleInspect = (eventTarget?: EventTarget | null) => {
      if (timer) clearTimeout(timer)
      const targetNode = eventTarget instanceof Node ? eventTarget : null
      if (isEditableElement(targetNode) || isInsideOverlay(targetNode)) {
        return
      }

      timer = setTimeout(() => {
        const container = containerRef.current
        if (!container) return
        if (isEditableElement(document.activeElement)) return

        const selection = window.getSelection()
        if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
          return
        }

        const range = selection.getRangeAt(0)
        if (
          isEditableElement(range.commonAncestorContainer) ||
          isInsideOverlay(range.commonAncestorContainer)
        ) {
          return
        }

        if (!container.contains(range.commonAncestorContainer)) {
          return
        }

        const rawText = (selection.toString() || range.toString()).trim()
        if (!rawText) return

        const text = rawText.slice(0, MAX_SELECTION_CHARS).trim()
        if (!text) return

        const contextSentence = getBlockContextForRange(range, container, text)
        onSelectRef.current({
          text,
          ...(contextSentence ? { contextSentence } : {}),
          rect: toRectLike(range),
        })
      }, debounceMs)
    }

    const onMouseUp = (event: MouseEvent) => {
      scheduleInspect(event.target)
    }

    const onTouchEnd = (event: TouchEvent) => {
      scheduleInspect(event.target)
    }

    const onSelectionChange = () => {
      const selection = window.getSelection()
      if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
        if (timer) clearTimeout(timer)
        return
      }
      scheduleInspect(selection.anchorNode)
    }

    document.addEventListener("mouseup", onMouseUp)
    document.addEventListener("touchend", onTouchEnd, { passive: true })
    document.addEventListener("selectionchange", onSelectionChange)

    return () => {
      if (timer) clearTimeout(timer)
      document.removeEventListener("mouseup", onMouseUp)
      document.removeEventListener("touchend", onTouchEnd)
      document.removeEventListener("selectionchange", onSelectionChange)
    }
  }, [containerRef, debounceMs, enabled])
}
