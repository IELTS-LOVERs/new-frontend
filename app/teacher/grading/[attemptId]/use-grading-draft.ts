"use client"

import * as React from "react"
import {
  clearGradingDraft,
  EMPTY_CRITERION_COMMENTS,
  EMPTY_GRADING_DRAFT,
  loadGradingDraft,
  saveGradingDraft,
  writingReviewToDraft,
  type CriterionComments,
  type GradingDraft,
  type CriterionScores,
  type HydratableWritingReview,
} from "./grading-helpers"

function getReviewVersion(review?: HydratableWritingReview): string | null {
  if (!review) return null
  if ("id" in review && typeof review.id === "string" && review.id) {
    return `${review.id}:${review.updatedAt ?? ""}`
  }
  return JSON.stringify({
    t1s: review.task1?.score ?? null,
    t1c: review.task1?.comment ?? "",
    t1cc: review.task1?.criteriaComments,
    t2s: review.task2?.score ?? null,
    t2c: review.task2?.comment ?? "",
    t2cc: review.task2?.criteriaComments,
    gf: review.generalFeedback ?? "",
    t1r: review.task1?.criteria,
    t2r: review.task2?.criteria,
    tags: review.errorTags,
  })
}

export function useGradingDraft(
  attemptId: string,
  initialReview?: HydratableWritingReview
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
  task1Criteria?: CriterionScores
  task2Criteria?: CriterionScores
  task1CriteriaComments?: CriterionComments
  task2CriteriaComments?: CriterionComments
  setCriteria: (task: 1 | 2, scores: CriterionScores, band: string | null) => void
  setCriterionComment: (task: 1 | 2, key: keyof CriterionComments, value: string) => void
  errorTags?: string[]
  toggleErrorTag: (tag: string) => void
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

  function setCriteria(task: 1 | 2, scores: CriterionScores, band: string | null) {
    setHasUserEdited(true)
    setDraft((previous) => task === 1
      ? { ...previous, task1Criteria: scores, task1Score: band ?? previous.task1Score }
      : { ...previous, task2Criteria: scores, task2Score: band ?? previous.task2Score })
  }

  const setCriterionComment = React.useCallback(
    (task: 1 | 2, key: keyof CriterionComments, value: string) => {
      setHasUserEdited(true)
      setDraft((previous) => {
        if (task === 1) {
          const base = previous.task1CriteriaComments ?? EMPTY_CRITERION_COMMENTS
          return {
            ...previous,
            task1CriteriaComments: { ...base, [key]: value },
          }
        }
        const base = previous.task2CriteriaComments ?? EMPTY_CRITERION_COMMENTS
        return {
          ...previous,
          task2CriteriaComments: { ...base, [key]: value },
        }
      })
    },
    []
  )

  function toggleErrorTag(tag: string) {
    setHasUserEdited(true)
    setDraft((previous) => {
      const tags = previous.errorTags ?? []
      return { ...previous, errorTags: tags.includes(tag) ? tags.filter((value) => value !== tag) : [...tags, tag] }
    })
  }

  return {
    task1Criteria: draft.task1Criteria,
    task2Criteria: draft.task2Criteria,
    task1CriteriaComments: draft.task1CriteriaComments,
    task2CriteriaComments: draft.task2CriteriaComments,
    errorTags: draft.errorTags,
    setCriteria,
    setCriterionComment,
    toggleErrorTag,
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
