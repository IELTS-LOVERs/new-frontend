"use client"

import * as React from "react"
import { toast } from "sonner"

export type ClipboardAction = "COPY" | "CUT" | "PASTE" | "DROP"

const ACTION_LABEL: Record<ClipboardAction, string> = {
  COPY: "sao chép",
  CUT: "cắt",
  PASTE: "dán",
  DROP: "kéo thả",
}

export interface UseClipboardGuardOptions {
  /** Optional container ref to scope clipboard blocking (e.g. Writing editor only). */
  targetRef?: React.RefObject<HTMLElement | null>
  /** Toast description override */
  description?: string
}

/**
 * #10: block copy / cut / paste / drop while still allowing text selection so students
 * can highlight and take notes. Mock exams keep their own anti-cheat listeners
 * (which also record COPY/CUT/PASTE events), so this hook is used for practice exams
 * with `disableTextSelection` or Writing practice with `writingDiscipline.blockClipboard`.
 */
export function useClipboardGuard(
  enabled: boolean,
  onBlocked?: (action: ClipboardAction) => void,
  options?: UseClipboardGuardOptions
) {
  const lastToastRef = React.useRef(0)
  const onBlockedRef = React.useRef(onBlocked)
  const targetRef = options?.targetRef
  const description =
    options?.description ?? "Bạn vẫn có thể bôi đen để highlight hoặc ghi chú."

  React.useLayoutEffect(() => {
    onBlockedRef.current = onBlocked
  }, [onBlocked])

  React.useEffect(() => {
    if (!enabled || typeof document === "undefined") return

    const isInsideTarget = (target: EventTarget | null): boolean => {
      if (!targetRef) return true
      const el = targetRef.current
      if (!el) return false
      return target instanceof Node ? el.contains(target) : false
    }

    const notify = (action: ClipboardAction) => {
      onBlockedRef.current?.(action)
      const now = Date.now()
      if (now - lastToastRef.current < 2000) return
      lastToastRef.current = now

      toast.warning(`Không thể ${ACTION_LABEL[action]} trong vùng viết`, {
        description,
      })
    }

    const blockClipboard = (action: ClipboardAction) => (event: ClipboardEvent) => {
      if (!isInsideTarget(event.target)) return
      event.preventDefault()
      notify(action)
    }

    const onDrop = (event: DragEvent) => {
      if (!isInsideTarget(event.target)) return
      event.preventDefault()
      notify("DROP")
    }

    const onBeforeInput = (event: InputEvent) => {
      if (!isInsideTarget(event.target)) return
      if (
        event.inputType === "insertFromPaste" ||
        event.inputType === "insertFromPasteAsQuotation" ||
        event.inputType === "insertFromDrop"
      ) {
        event.preventDefault()
        notify(event.inputType === "insertFromDrop" ? "DROP" : "PASTE")
      }
    }

    const onCopy = blockClipboard("COPY")
    const onCut = blockClipboard("CUT")
    const onPaste = blockClipboard("PASTE")

    document.addEventListener("copy", onCopy)
    document.addEventListener("cut", onCut)
    document.addEventListener("paste", onPaste)
    document.addEventListener("drop", onDrop)
    document.addEventListener("beforeinput", onBeforeInput as EventListener)

    return () => {
      document.removeEventListener("copy", onCopy)
      document.removeEventListener("cut", onCut)
      document.removeEventListener("paste", onPaste)
      document.removeEventListener("drop", onDrop)
      document.removeEventListener("beforeinput", onBeforeInput as EventListener)
    }
  }, [enabled, targetRef, description])
}
