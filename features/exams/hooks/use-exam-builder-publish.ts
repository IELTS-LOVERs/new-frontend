"use client"

import * as React from "react"
import { toast } from "sonner"
import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"
import type { usePublishExamMutation, useTeacherExamDetailQuery } from "@/hooks/use-exams"
import type {
  BuilderExam,
  IExamCurriculum,
  IExamPostSubmissionResources,
} from "@/lib/api/types"
import {
  MAX_PARTS,
  defaultSectionTitle,
  isDefaultSectionTitle,
} from "@/features/exams/lib/exam-builder-helpers"
import { computeExamIssues, type Issue } from "@/features/exams/lib/exam-issues"
import type { BuilderSnapshot } from "./use-exam-builder-persistence"

interface UseExamBuilderPublishArgs {
  exam: BuilderExam | null
  openAt: string
  closeAt: string
  numbering: Map<string, number>
  getLatestSnapshot: () => BuilderSnapshot
  hasPendingSave: () => boolean
  isDirty: () => boolean
  resetHydration: () => void
  requestResync: () => void
  markPublished: () => void
  syncIssues: (issues: Issue[]) => void
  examQuery: ReturnType<typeof useTeacherExamDetailQuery>
  publishMutation: ReturnType<typeof usePublishExamMutation>
  doSave: (options?: { force?: boolean }) => Promise<void>
  commitExamUpdate: (updater: (prev: BuilderExam | null) => BuilderExam | null) => BuilderExam | null
  setStatus: React.Dispatch<React.SetStateAction<"draft" | "published" | "closed">>
  setResources: React.Dispatch<React.SetStateAction<IExamPostSubmissionResources | undefined>>
  setErrorsOpen: React.Dispatch<React.SetStateAction<boolean>>
  setPublishConfirmOpen: React.Dispatch<React.SetStateAction<boolean>>
  setSuccessOpen: React.Dispatch<React.SetStateAction<boolean>>
}

export function useExamBuilderPublish({
  exam,
  openAt,
  closeAt,
  numbering,
  getLatestSnapshot,
  hasPendingSave,
  isDirty,
  resetHydration,
  requestResync,
  markPublished,
  syncIssues,
  examQuery,
  publishMutation,
  doSave,
  commitExamUpdate,
  setStatus,
  setResources,
  setErrorsOpen,
  setPublishConfirmOpen,
  setSuccessOpen,
}: UseExamBuilderPublishArgs) {
  const deferredExam = React.useDeferredValue(exam)
  const deferredOpenAt = React.useDeferredValue(openAt)
  const deferredCloseAt = React.useDeferredValue(closeAt)

  const issues = React.useMemo<Issue[]>(() => {
    return computeExamIssues(deferredExam, deferredOpenAt, deferredCloseAt, numbering)
  }, [deferredExam, deferredOpenAt, deferredCloseAt, numbering])

  const errors = issues.filter((i) => i.level === "error")
  const warnings = issues.filter((i) => i.level === "warning")

  React.useEffect(() => {
    syncIssues(issues)
  }, [issues, syncIssues])

  const doPublish = React.useCallback(async () => {
    if (hasPendingSave()) {
      await doSave({ force: true })
      if (isDirty()) return
    }
    try {
      await publishMutation.mutateAsync()
      markPublished()
      setStatus("published")
      setPublishConfirmOpen(false)
      setSuccessOpen(true)
      resetHydration()
      await examQuery.refetch()
    } catch (err) {
      if (err instanceof ApiError && err.code === "EXAM_EMPTY") {
        setPublishConfirmOpen(false)
        setErrorsOpen(true)
      } else {
        toast.error(formatApiError(err, "Không thể xuất bản đề."))
      }
    }
  }, [
    hasPendingSave,
    isDirty,
    doSave,
    publishMutation,
    markPublished,
    setStatus,
    setPublishConfirmOpen,
    setSuccessOpen,
    resetHydration,
    examQuery,
    setErrorsOpen,
  ])

  const handlePublish = React.useCallback(() => {
    const snapshot = getLatestSnapshot()
    const currentIssues = computeExamIssues(
      snapshot.exam,
      snapshot.openAt,
      snapshot.closeAt,
      numbering
    )
    const currentErrors = currentIssues.filter((i) => i.level === "error")
    const currentWarnings = currentIssues.filter((i) => i.level === "warning")
    if (currentErrors.length > 0) {
      setErrorsOpen(true)
      return
    }
    if (currentWarnings.length > 0) {
      setPublishConfirmOpen(true)
      return
    }
    void doPublish()
  }, [getLatestSnapshot, numbering, doPublish, setErrorsOpen, setPublishConfirmOpen])

  const handleCurriculumSynced = React.useCallback(
    (curriculum: IExamCurriculum) => {
      commitExamUpdate((prev) => {
        if (!prev) return prev
        const nextPart = curriculum.part
        const shouldSyncSection =
          prev.kind === "practice" &&
          prev.sections.length === 1 &&
          prev.sections[0].skill !== "writing" &&
          typeof nextPart === "number" &&
          nextPart >= 1 &&
          nextPart <= MAX_PARTS[prev.sections[0].skill]
        return {
          ...prev,
          curriculum,
          sections: shouldSyncSection
            ? prev.sections.map((s, idx) =>
                idx === 0
                  ? {
                      ...s,
                      part: nextPart,
                      title: isDefaultSectionTitle(s.skill, s.title)
                        ? defaultSectionTitle(s.skill, nextPart)
                        : s.title,
                    }
                  : s
              )
            : prev.sections,
        }
      })
      requestResync()
      void examQuery.refetch()
    },
    [commitExamUpdate, examQuery, requestResync]
  )

  const handleResourcesSynced = React.useCallback(
    (updatedResources: IExamPostSubmissionResources) => {
      setResources(updatedResources)
      requestResync()
      void examQuery.refetch()
    },
    [examQuery, requestResync, setResources]
  )

  return {
    issues,
    errors,
    warnings,
    doPublish,
    handlePublish,
    handleCurriculumSynced,
    handleResourcesSynced,
  }
}
