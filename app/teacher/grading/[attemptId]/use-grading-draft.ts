"use client"

import * as React from "react"
import type { WritingReview } from "@/lib/api/types"
import {
  clearGradingDraft,
  EMPTY_GRADING_DRAFT,
  loadGradingDraft,
  saveGradingDraft,
  writingReviewToDraft,
  type GradingDraft,
} from "./grading-helpers"

function getReviewVersion(review?: WritingReview | null): string | null {
  if (!review) return null
  return `${review.id}:${review.updatedAt ?? ""}`
}

export function useGradingDraft(
  attemptId: string,
  initialReview?: WritingReview | null
): {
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
  const currentReviewVersion = getReviewVersion(initialReview)
  const [hasLocalDraft, setHasLocalDraft] = React.useState(
    () => loadGradingDraft(attemptId) !== null
  )
  const [hasUserEdited, setHasUserEdited] = React.useState(false)
  const [hydratedReviewVersion, setHydratedReviewVersion] = React.useState<string | null>(
    currentReviewVersion
  )
  const [draft, setDraft] = React.useState<GradingDraft>(
    () => loadGradingDraft(attemptId) ?? writingReviewToDraft(initialReview) ?? EMPTY_GRADING_DRAFT
  )

  if (
    initialReview &&
    currentReviewVersion !== null &&
    !hasLocalDraft &&
    !hasUserEdited &&
    hydratedReviewVersion !== currentReviewVersion
  ) {
    const nextDraft = writingReviewToDraft(initialReview)
    setHydratedReviewVersion(currentReviewVersion)
    if (nextDraft) {
      setDraft(nextDraft)
    }
  }

  React.useEffect(() => {
    if (!hasUserEdited && !hasLocalDraft) return
    saveGradingDraft(attemptId, draft)
  }, [attemptId, draft, hasUserEdited, hasLocalDraft])

  const setTask1Score: React.Dispatch<React.SetStateAction<string | null>> = React.useCallback(
    (value) => {
      setHasUserEdited(true)
      setDraft((prev) => ({
        ...prev,
        task1Score: typeof value === "function" ? value(prev.task1Score) : value,
      }))
    },
    []
  )

  const setTask1Comment: React.Dispatch<React.SetStateAction<string>> = React.useCallback(
    (value) => {
      setHasUserEdited(true)
      setDraft((prev) => ({
        ...prev,
        task1Comment: typeof value === "function" ? value(prev.task1Comment) : value,
      }))
    },
    []
  )

  const setTask2Score: React.Dispatch<React.SetStateAction<string | null>> = React.useCallback(
    (value) => {
      setHasUserEdited(true)
      setDraft((prev) => ({
        ...prev,
        task2Score: typeof value === "function" ? value(prev.task2Score) : value,
      }))
    },
    []
  )

  const setTask2Comment: React.Dispatch<React.SetStateAction<string>> = React.useCallback(
    (value) => {
      setHasUserEdited(true)
      setDraft((prev) => ({
        ...prev,
        task2Comment: typeof value === "function" ? value(prev.task2Comment) : value,
      }))
    },
    []
  )

  const setGeneralFeedback: React.Dispatch<React.SetStateAction<string>> = React.useCallback(
    (value) => {
      setHasUserEdited(true)
      setDraft((prev) => ({
        ...prev,
        generalFeedback: typeof value === "function" ? value(prev.generalFeedback) : value,
      }))
    },
    []
  )

  const clear = React.useCallback(() => {
    setHasLocalDraft(false)
    setHasUserEdited(false)
    setHydratedReviewVersion(currentReviewVersion)
    clearGradingDraft(attemptId)
  }, [attemptId, currentReviewVersion])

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
