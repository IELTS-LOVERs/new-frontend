"use client"

import * as React from "react"

export interface ActiveEditorRegistration {
  element: HTMLTextAreaElement
  getValue: () => string
  onChange: (nextValue: string) => void
}

/**
 * Inserts text directly at the active textarea cursor without touching the browser clipboard.
 */
export function useInsertAtCursor() {
  const activeRef = React.useRef<ActiveEditorRegistration | null>(null)
  const selectionRef = React.useRef<{ start: number; end: number }>({
    start: 0,
    end: 0,
  })

  const registerActiveEditor = React.useCallback(
    (registration: ActiveEditorRegistration | null) => {
      activeRef.current = registration
      if (registration) {
        const el = registration.element
        selectionRef.current = {
          start: el.selectionStart ?? el.value.length,
          end: el.selectionEnd ?? el.value.length,
        }
      }
    },
    []
  )

  const recordSelection = React.useCallback((el: HTMLTextAreaElement) => {
    selectionRef.current = {
      start: el.selectionStart ?? el.value.length,
      end: el.selectionEnd ?? el.value.length,
    }
  }, [])

  const insertAtCursor = React.useCallback((rawText: string): boolean => {
    const reg = activeRef.current
    if (!reg) return false
    const current = reg.getValue()
    const start = Math.min(
      Math.max(0, reg.element.selectionStart ?? selectionRef.current.start),
      current.length
    )
    const end = Math.min(
      Math.max(start, reg.element.selectionEnd ?? selectionRef.current.end),
      current.length
    )

    const before = current.slice(0, start)
    const after = current.slice(end)
    const needsLeadingSpace =
      before.length > 0 && !/\s$/.test(before) && !/^\s/.test(rawText)
    const needsTrailingSpace =
      after.length > 0 && !/^\s/.test(after) && !/\s$/.test(rawText)

    const inserted = `${needsLeadingSpace ? " " : ""}${rawText}${needsTrailingSpace ? " " : ""}`
    const nextValue = `${before}${inserted}${after}`
    const nextCaret = before.length + inserted.length

    reg.onChange(nextValue)
    selectionRef.current = { start: nextCaret, end: nextCaret }

    if (typeof window !== "undefined") {
      window.requestAnimationFrame(() => {
        try {
          reg.element.focus()
          reg.element.setSelectionRange(nextCaret, nextCaret)
        } catch {
          // Ignore focus/selection failures on detached elements
        }
      })
    }

    return true
  }, [])

  return {
    registerActiveEditor,
    recordSelection,
    insertAtCursor,
  }
}
