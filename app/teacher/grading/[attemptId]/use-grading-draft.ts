"use client"

import * as React from "react"
import {
  clearGradingDraft,
  EMPTY_GRADING_DRAFT,
  loadGradingDraft,
  saveGradingDraft,
  type GradingDraft,
} from "./grading-helpers"

export function useGradingDraft(attemptId: string): {
  task1Score: string | null
  setTask1Score: React.Dispatch<React.SetStateAction<string | null>>
  task1Comment: string
  setTask1Comment: React.Dispatch<React.SetStateAction<string>>
  task2Score: string | null
  setTask2Score: React.Dispatch<React.SetStateAction<string | null>>
  task2Comment: string
  setTask2Comment: React.Dispatch<React.SetStateAction<string>>
  generalFeedback: string
  setGeneralFeedback: React.Dispatch<React.SetStateAction<string>>
  clear: () => void
} {
  const [draft, setDraft] = React.useState<GradingDraft>(
    () => loadGradingDraft(attemptId) ?? EMPTY_GRADING_DRAFT
  )

  React.useEffect(() => {
    saveGradingDraft(attemptId, draft)
  }, [attemptId, draft])

  const setTask1Score: React.Dispatch<React.SetStateAction<string | null>> = React.useCallback(
    (value) =>
      setDraft((prev) => ({
        ...prev,
        task1Score: typeof value === "function" ? value(prev.task1Score) : value,
      })),
    []
  )

  const setTask1Comment: React.Dispatch<React.SetStateAction<string>> = React.useCallback(
    (value) =>
      setDraft((prev) => ({
        ...prev,
        task1Comment: typeof value === "function" ? value(prev.task1Comment) : value,
      })),
    []
  )

  const setTask2Score: React.Dispatch<React.SetStateAction<string | null>> = React.useCallback(
    (value) =>
      setDraft((prev) => ({
        ...prev,
        task2Score: typeof value === "function" ? value(prev.task2Score) : value,
      })),
    []
  )

  const setTask2Comment: React.Dispatch<React.SetStateAction<string>> = React.useCallback(
    (value) =>
      setDraft((prev) => ({
        ...prev,
        task2Comment: typeof value === "function" ? value(prev.task2Comment) : value,
      })),
    []
  )

  const setGeneralFeedback: React.Dispatch<React.SetStateAction<string>> = React.useCallback(
    (value) =>
      setDraft((prev) => ({
        ...prev,
        generalFeedback: typeof value === "function" ? value(prev.generalFeedback) : value,
      })),
    []
  )

  const clear = React.useCallback(() => {
    clearGradingDraft(attemptId)
  }, [attemptId])

  return {
    task1Score: draft.task1Score,
    setTask1Score,
    task1Comment: draft.task1Comment,
    setTask1Comment,
    task2Score: draft.task2Score,
    setTask2Score,
    task2Comment: draft.task2Comment,
    setTask2Comment,
    generalFeedback: draft.generalFeedback,
    setGeneralFeedback,
    clear,
  }
}
