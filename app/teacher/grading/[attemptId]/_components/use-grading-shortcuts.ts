"use client"

import * as React from "react"
import { useRouter } from "next/navigation"

export interface UseGradingShortcutsOptions {
  isPending: boolean
  prevAttemptId: string | null
  nextAttemptId: string | null
  hasTask1: boolean
  hasTask2: boolean
  onSaveNext: () => void
  onSelectTask: (task: "task1" | "task2") => void
}

export function useGradingShortcuts({
  isPending,
  prevAttemptId,
  nextAttemptId,
  hasTask1,
  hasTask2,
  onSaveNext,
  onSelectTask,
}: UseGradingShortcutsOptions) {
  const router = useRouter()

  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const typing =
        target instanceof HTMLElement &&
        (target.tagName === "TEXTAREA" ||
          target.tagName === "INPUT" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)

      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault()
        if (!isPending) onSaveNext()
        return
      }
      if (typing) return
      if (e.key === "[") {
        if (prevAttemptId) router.push(`/teacher/grading/${prevAttemptId}`)
      } else if (e.key === "]") {
        if (nextAttemptId) router.push(`/teacher/grading/${nextAttemptId}`)
      } else if (e.key === "1") {
        if (hasTask1) onSelectTask("task1")
      } else if (e.key === "2") {
        if (hasTask2) onSelectTask("task2")
      }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [isPending, onSaveNext, prevAttemptId, nextAttemptId, router, hasTask1, hasTask2, onSelectTask])
}
