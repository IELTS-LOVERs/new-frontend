"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { cn } from "@/lib/utils"
import {
  HL_ITEM_ATTR,
  HL_TARGET_ATTR,
  createHighlightId,
  findHighlightTarget,
  getRangeRect,
  getSelectionOffsets,
  isOverlapping,
  type ExamHighlightItem,
} from "@/features/exam-engine/lib/highlight"
import {
  HighlightContext,
  POPOVER_ATTR,
  POPOVER_WIDTH,
  anchoredStyle,
  flashHighlightElement,
  useHighlights,
  type EditorState,
  type HighlightApi,
  type TooltipState,
} from "./highlight/highlight-context"
import { HighlightTooltip } from "./highlight/highlight-tooltip"
import { NoteEditorPopover } from "./highlight/note-editor-popover"
import { NotesDrawer } from "./highlight/notes-drawer"
import { SelectableHighlightedText } from "./highlight/selectable-highlighted-text"
import { HighlightControls } from "./highlight/highlight-controls"

export {
  useHighlights,
  SelectableHighlightedText,
  HighlightControls,
  type HighlightApi,
}

/**
 * Wraps a section (passage + questions) and wires up selection → floating
 * tooltip → highlight/note, plus click-to-edit/delete on existing marks.
 */
export function HighlightLayer({
  sectionIndex,
  items: propItems,
  onItemsChange,
  notesOpen: propNotesOpen,
  onNotesOpenChange,
  onFocusHighlightItem,
  disabled = false,
  children,
  className,
}: {
  sectionIndex: number
  items?: ExamHighlightItem[]
  onItemsChange?: (items: ExamHighlightItem[]) => void
  notesOpen?: boolean
  onNotesOpenChange?: (open: boolean) => void
  onFocusHighlightItem?: (item: ExamHighlightItem) => void
  disabled?: boolean
  children: React.ReactNode
  className?: string
}) {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const [internalItems, setInternalItems] = React.useState<ExamHighlightItem[]>([])
  const isControlled = propItems !== undefined
  const items = isControlled ? propItems : internalItems

  // Keep latest items and callback in refs to avoid stale closures in addHighlight / handlers
  const itemsRef = React.useRef(items)
  const onItemsChangeRef = React.useRef(onItemsChange)
  React.useLayoutEffect(() => {
    itemsRef.current = items
  }, [items])
  React.useLayoutEffect(() => {
    onItemsChangeRef.current = onItemsChange
  }, [onItemsChange])

  const [tooltip, setTooltip] = React.useState<TooltipState | null>(null)
  const [editor, setEditor] = React.useState<EditorState | null>(null)
  const [internalNotesOpen, setInternalNotesOpen] = React.useState(false)
  const isNotesControlled = propNotesOpen !== undefined
  const isNotesOpen = isNotesControlled ? propNotesOpen : internalNotesOpen
  const onNotesOpenChangeRef = React.useRef(onNotesOpenChange)
  const onFocusHighlightItemRef = React.useRef(onFocusHighlightItem)
  React.useLayoutEffect(() => {
    onNotesOpenChangeRef.current = onNotesOpenChange
  }, [onNotesOpenChange])
  React.useLayoutEffect(() => {
    onFocusHighlightItemRef.current = onFocusHighlightItem
  }, [onFocusHighlightItem])
  const setIsNotesOpen = React.useCallback(
    (open: boolean) => {
      if (!isNotesControlled) setInternalNotesOpen(open)
      onNotesOpenChangeRef.current?.(open)
    },
    [isNotesControlled]
  )
  const [portalTarget, setPortalTarget] = React.useState<HTMLElement | null>(null)

  React.useEffect(() => {
    const root = containerRef.current?.closest("[data-exam-overlay-root]")
    setPortalTarget(root instanceof HTMLElement ? root : document.body)
  }, [])

  const sectionItems = React.useMemo(
    () => items.filter((i) => i.sectionIndex === sectionIndex),
    [items, sectionIndex]
  )

  const sectionNotes = React.useMemo(
    () => sectionItems.filter((i) => Boolean(i.note && i.note.trim())),
    [sectionItems]
  )

  const itemsFor = React.useCallback(
    (targetId: string) =>
      items.filter(
        (i) => i.sectionIndex === sectionIndex && i.targetId === targetId
      ),
    [items, sectionIndex]
  )

  const setItems = React.useCallback(
    (updater: React.SetStateAction<ExamHighlightItem[]>) => {
      if (isControlled) {
        const next =
          typeof updater === "function" ? updater(itemsRef.current) : updater
        onItemsChangeRef.current?.(next)
      } else {
        setInternalItems(updater)
      }
    },
    [isControlled]
  )

  const addHighlight = React.useCallback<HighlightApi["addHighlight"]>(
    (input) => {
      const item: ExamHighlightItem = {
        id: createHighlightId(),
        sectionIndex,
        targetId: input.targetId,
        start: input.start,
        end: input.end,
        text: input.text,
        note: input.note,
        createdAt: Date.now(),
      }
      setItems((prev) => [
        // Drop anything that overlaps the new range within the same target so offsets stay disjoint.
        ...prev.filter(
          (i) =>
            !(
              i.sectionIndex === sectionIndex &&
              i.targetId === input.targetId &&
              isOverlapping(i, input)
            )
        ),
        item,
      ])
      return item
    },
    [sectionIndex, setItems]
  )

  const updateNote = React.useCallback(
    (id: string, note: string) => {
      setItems((prev) =>
        prev.map((i) =>
          i.id === id ? { ...i, note: note.trim() || undefined } : i
        )
      )
    },
    [setItems]
  )

  const removeItem = React.useCallback(
    (id: string) => {
      setItems((prev) => prev.filter((i) => i.id !== id))
    },
    [setItems]
  )

  const clearSection = React.useCallback(() => {
    setItems((prev) => prev.filter((i) => i.sectionIndex !== sectionIndex))
  }, [sectionIndex, setItems])

  const [pendingFocusId, setPendingFocusId] = React.useState<string | null>(null)

  const focusHighlight = React.useCallback((id: string) => {
    const item = itemsRef.current.find((i) => i.id === id)
    if (item) {
      onFocusHighlightItemRef.current?.(item)
    }
    const mark = document.querySelector<HTMLElement>(`[${HL_ITEM_ATTR}="${id}"]`)
    if (mark) {
      mark.scrollIntoView?.({ behavior: "smooth", block: "center" })
      flashHighlightElement(mark, 1200)
      setPendingFocusId(null)
      return
    }
    setPendingFocusId(id)
  }, [])

  React.useEffect(() => {
    if (!pendingFocusId) return
    const raf = window.requestAnimationFrame(() => {
      const mark = document.querySelector<HTMLElement>(
        `[${HL_ITEM_ATTR}="${pendingFocusId}"]`
      )
      if (mark) {
        mark.scrollIntoView?.({ behavior: "smooth", block: "center" })
        flashHighlightElement(mark, 1200)
      }
      setPendingFocusId(null)
    })
    return () => window.cancelAnimationFrame(raf)
  }, [pendingFocusId])

  // ─── Selection → floating tooltip (desktop mouse + mobile touch selection) ───────
  React.useEffect(() => {
    let selectionTimer: ReturnType<typeof setTimeout> | null = null

    const inspectSelection = () => {
      if (disabled) return
      const container = containerRef.current
      if (!container) return

      const selection = window.getSelection()
      if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
        return
      }
      const range = selection.getRangeAt(0)
      const root = findHighlightTarget(range.commonAncestorContainer)
      if (!root || !container.contains(root)) return

      const offsets = getSelectionOffsets(range, root)
      const text = range.toString()
      if (!offsets || !text.trim()) return

      setTooltip({
        targetId: root.getAttribute(HL_TARGET_ATTR) ?? "",
        start: offsets.start,
        end: offsets.end,
        text,
        rect: getRangeRect(range),
      })
    }

    const onMouseUp = (event: MouseEvent) => {
      if (disabled) return
      const container = containerRef.current
      const target = event.target as Node | null
      if (!container || !target || !container.contains(target)) return
      if ((target as HTMLElement).closest?.(`[${POPOVER_ATTR}]`)) return
      inspectSelection()
    }

    const onTouchEnd = (event: TouchEvent) => {
      if (disabled) return
      const target = event.target as HTMLElement | null
      if (target?.closest?.(`[${POPOVER_ATTR}]`)) return
      if (selectionTimer) clearTimeout(selectionTimer)
      selectionTimer = setTimeout(inspectSelection, 140)
    }

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null
      if (target?.closest?.(`[${POPOVER_ATTR}]`)) return
      setTooltip(null)
      setEditor(null)
    }

    const onSelectionChange = () => {
      if (selectionTimer) clearTimeout(selectionTimer)
      const selection = window.getSelection()
      if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
        setTooltip(null)
        return
      }
      // On mobile touch browsers, dragging selection handles emits selectionchange
      // continuously; debounce to surface the Highlight/Note bar smoothly.
      selectionTimer = setTimeout(inspectSelection, 180)
    }

    document.addEventListener("mouseup", onMouseUp)
    document.addEventListener("touchend", onTouchEnd, { passive: true })
    document.addEventListener("pointerdown", onPointerDown)
    document.addEventListener("selectionchange", onSelectionChange)
    return () => {
      if (selectionTimer) clearTimeout(selectionTimer)
      document.removeEventListener("mouseup", onMouseUp)
      document.removeEventListener("touchend", onTouchEnd)
      document.removeEventListener("pointerdown", onPointerDown)
      document.removeEventListener("selectionchange", onSelectionChange)
    }
  }, [disabled])

  // ─── Click an existing mark → open the note editor ────────────────────────
  const onContainerClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (disabled) return
    const mark = (event.target as HTMLElement).closest?.(
      `[${HL_ITEM_ATTR}]`
    ) as HTMLElement | null
    if (!mark) return
    const id = mark.getAttribute(HL_ITEM_ATTR)
    const item = items.find((i) => i.id === id)
    if (!item) return
    const rect = mark.getBoundingClientRect()
    setTooltip(null)
    setEditor({
      item,
      style: {
        left: Math.max(
          8,
          Math.min(rect.left, (window.innerWidth || 1440) - POPOVER_WIDTH - 16)
        ),
        top: rect.bottom + 8,
      },
    })
  }

  const clearSelection = () => window.getSelection()?.removeAllRanges()

  const handleHighlight = () => {
    if (!tooltip) return
    addHighlight({
      targetId: tooltip.targetId,
      start: tooltip.start,
      end: tooltip.end,
      text: tooltip.text,
    })
    clearSelection()
    setTooltip(null)
  }

  const handleAddNote = () => {
    if (!tooltip) return
    const item = addHighlight({
      targetId: tooltip.targetId,
      start: tooltip.start,
      end: tooltip.end,
      text: tooltip.text,
    })
    clearSelection()
    setTooltip(null)
    setEditor({ item, style: anchoredStyle(tooltip.rect, "below") })
  }

  const api: HighlightApi = {
    sectionIndex,
    disabled,
    sectionItems,
    sectionNotes,
    itemsFor,
    addHighlight,
    updateNote,
    removeItem,
    clearSection,
    isNotesOpen,
    setIsNotesOpen,
    openNotes: () => setIsNotesOpen(true),
    closeNotes: () => setIsNotesOpen(false),
    focusHighlight,
  }

  return (
    <HighlightContext.Provider value={api}>
      <div
        ref={containerRef}
        className={cn("relative", className)}
        onClick={onContainerClick}
      >
        {children}
      </div>

      {tooltip &&
        portalTarget &&
        createPortal(
          <HighlightTooltip
            tooltip={tooltip}
            onDismissTooltip={() => setTooltip(null)}
            onAddNote={handleAddNote}
            onHighlight={handleHighlight}
          />,
          portalTarget
        )}

      {editor &&
        portalTarget &&
        createPortal(
          <NoteEditorPopover
            key={editor.item.id}
            item={editor.item}
            style={editor.style}
            onSave={(note) => {
              updateNote(editor.item.id, note)
              setEditor(null)
            }}
            onDelete={() => {
              removeItem(editor.item.id)
              setEditor(null)
            }}
            onClose={() => setEditor(null)}
          />,
          portalTarget
        )}

      <NotesDrawer
        open={isNotesOpen}
        onOpenChange={setIsNotesOpen}
        notes={sectionNotes}
        onFocus={focusHighlight}
        onUpdate={updateNote}
        onDelete={removeItem}
      />
    </HighlightContext.Provider>
  )
}
