"use client"

import * as React from "react"
import { toast } from "sonner"
import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"
import {
  usePublishExamMutation,
  useTeacherExamDetailQuery,
  useUpdateExamMutation,
} from "@/hooks/use-exams"
import type {
  BuilderExam,
  IExamPostSubmissionResources,
} from "@/lib/api/types"
import {
  computeExamNumbering,
  firstDraftValidationIssue,
  toLocalExam,
  toLocalInputValue,
  toUpdatePayload,
} from "@/features/exams/lib/exam-builder-helpers"
import { computeExamIssues, type Issue } from "@/features/exams/lib/exam-issues"

export type ExamSaveStatus = "saved" | "saving" | "error" | "pending"

export interface BuilderSnapshot {
  exam: BuilderExam | null
  openAt: string
  closeAt: string
  status: "draft" | "published" | "closed"
}

interface PersistenceDialogSetters {
  setSaveConfirmOpen: React.Dispatch<React.SetStateAction<boolean>>
  setErrorsOpen: React.Dispatch<React.SetStateAction<boolean>>
}

export function useExamBuilderPersistence(
  examId: string,
  { setSaveConfirmOpen, setErrorsOpen }: PersistenceDialogSetters
) {
  const examQuery = useTeacherExamDetailQuery(examId)
  const updateMutation = useUpdateExamMutation(examId)
  const publishMutation = usePublishExamMutation(examId)

  const [exam, setExam] = React.useState<BuilderExam | null>(null)
  const [status, setStatus] = React.useState<"draft" | "published" | "closed">("draft")
  const [openAt, setOpenAt] = React.useState<string>("")
  const [closeAt, setCloseAt] = React.useState<string>("")
  const [saveStatus, setSaveStatus] = React.useState<ExamSaveStatus>("saved")
  const [lastSavedAt, setLastSavedAt] = React.useState<Date | null>(null)
  const [resources, setResources] = React.useState<IExamPostSubmissionResources | undefined>(
    undefined
  )

  const saveTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const isMountedRef = React.useRef(true)
  const dirtyRef = React.useRef(false)
  const resyncPendingRef = React.useRef(false)
  // Always points at the most recent builder snapshot. `doSave` reads from here
  // instead of closing over `exam`, which otherwise drops the last keystroke.
  const latestRef = React.useRef<BuilderSnapshot>({ exam, openAt, closeAt, status })
  const issuesRef = React.useRef<Issue[]>([])
  const hydratedFor = React.useRef<string | null>(null)

  React.useEffect(() => {
    const data = examQuery.data
    if (!data) return
    const syncFullSnapshot = () => {
      const nextExam = toLocalExam(data)
      const nextOpenAt = toLocalInputValue(data.openAt)
      const nextCloseAt = toLocalInputValue(data.closeAt)
      setExam(nextExam)
      setOpenAt(nextOpenAt)
      setCloseAt(nextCloseAt)
      latestRef.current = {
        exam: nextExam,
        openAt: nextOpenAt,
        closeAt: nextCloseAt,
        status: data.status,
      }
    }
    if (hydratedFor.current !== examId) {
      hydratedFor.current = examId
      resyncPendingRef.current = false
      dirtyRef.current = false
      setResources(data.postSubmissionResources)
      setStatus(data.status)
      syncFullSnapshot()
      return
    }
    if (resyncPendingRef.current) {
      resyncPendingRef.current = false
      setResources(data.postSubmissionResources)
      setStatus(data.status)
      latestRef.current = { ...latestRef.current, status: data.status }
      if (!dirtyRef.current) syncFullSnapshot()
    }
  }, [examQuery.data, examId])

  React.useEffect(() => {
    latestRef.current = { exam, openAt, closeAt, status }
  }, [exam, openAt, closeAt, status])

  const reportSaveError = React.useCallback((err: unknown, fallback: string) => {
    const detail = err instanceof ApiError ? err.details : undefined
    const detailMessage =
      Array.isArray(detail) && detail.length > 0 && typeof detail[0]?.message === "string"
        ? detail[0].message
        : null
    toast.error(formatApiError(err, fallback), {
      description: detailMessage ?? undefined,
    })
  }, [])

  const attemptsCount = examQuery.data?.attemptsCount ?? 0
  const activeAttemptsCount = examQuery.data?.activeAttemptsCount ?? 0

  const numbering = React.useMemo(() => computeExamNumbering(exam?.sections), [exam?.sections])

  const activeAttemptsCountRef = React.useRef(activeAttemptsCount)
  const numberingRef = React.useRef(numbering)
  const mutateAsyncRef = React.useRef(updateMutation.mutateAsync)
  const reportSaveErrorRef = React.useRef(reportSaveError)

  React.useEffect(() => {
    activeAttemptsCountRef.current = activeAttemptsCount
    numberingRef.current = numbering
    mutateAsyncRef.current = updateMutation.mutateAsync
    reportSaveErrorRef.current = reportSaveError
  }, [activeAttemptsCount, numbering, updateMutation.mutateAsync, reportSaveError])

  // Flush any pending debounced edit on unmount/navigation so changes within <1.5s are never lost.
  React.useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      const hadPendingTimer = saveTimer.current !== null
      if (saveTimer.current) {
        clearTimeout(saveTimer.current)
        saveTimer.current = null
      }
      if (!hadPendingTimer && !dirtyRef.current) return
      dirtyRef.current = false
      const snapshot = latestRef.current
      if (!snapshot.exam) return
      const isLive = snapshot.status !== "draft"
      if (isLive && activeAttemptsCountRef.current > 0) return
      if (isLive) {
        const liveIssues = computeExamIssues(
          snapshot.exam,
          snapshot.openAt,
          snapshot.closeAt,
          numberingRef.current
        )
        if (liveIssues.some((issue) => issue.level === "error")) return
      } else if (firstDraftValidationIssue(snapshot.exam)) {
        return
      }
      const payload = toUpdatePayload(snapshot.exam, snapshot.openAt, snapshot.closeAt)
      void mutateAsyncRef.current(payload).catch((err) => {
        reportSaveErrorRef.current(err, "Lưu đề thất bại.")
      })
    }
  }, [])

  const doSave = React.useCallback(
    async (options: { force?: boolean } = {}) => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current)
        saveTimer.current = null
      }
      const snapshot = latestRef.current
      if (!snapshot.exam) return

      const isLive = snapshot.status !== "draft"
      if (isLive && !options.force && activeAttemptsCount > 0) {
        if (isMountedRef.current) setSaveStatus("pending")
        return
      }

      if (isLive) {
        const liveIssues = computeExamIssues(
          snapshot.exam,
          snapshot.openAt,
          snapshot.closeAt,
          numbering
        )
        if (liveIssues.some((issue) => issue.level === "error")) {
          if (isMountedRef.current) setSaveStatus("error")
          return
        }
      } else {
        const draftIssue = firstDraftValidationIssue(snapshot.exam)
        if (draftIssue) {
          if (isMountedRef.current) setSaveStatus("error")
          return
        }
      }

      dirtyRef.current = false
      const payload = toUpdatePayload(snapshot.exam, snapshot.openAt, snapshot.closeAt)
      try {
        await updateMutation.mutateAsync(payload)
        if (isMountedRef.current) {
          setSaveStatus("saved")
          setLastSavedAt(new Date())
        }
      } catch (err) {
        if (isMountedRef.current) {
          dirtyRef.current = true
          setSaveStatus("error")
          reportSaveError(err, "Lưu đề thất bại.")
        }
      }
    },
    [updateMutation, reportSaveError, activeAttemptsCount, numbering]
  )

  const markDirty = React.useCallback(() => {
    dirtyRef.current = true
    setSaveStatus("saving")
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      saveTimer.current = null
      void doSave()
    }, 1500)
  }, [doSave])

  const handleExplicitSave = React.useCallback(async () => {
    const isLive = latestRef.current.status !== "draft"
    const currentIssues = computeExamIssues(
      latestRef.current.exam,
      latestRef.current.openAt,
      latestRef.current.closeAt,
      numbering
    )
    if (isLive && currentIssues.some((issue) => issue.level === "error")) {
      setErrorsOpen(true)
      return
    }
    if (isLive && activeAttemptsCount > 0) {
      setSaveConfirmOpen(true)
      return
    }
    await doSave({ force: true })
  }, [doSave, activeAttemptsCount, numbering, setErrorsOpen, setSaveConfirmOpen])

  const confirmSave = React.useCallback(async () => {
    setSaveConfirmOpen(false)
    await doSave({ force: true })
  }, [doSave, setSaveConfirmOpen])

  const commitExamUpdate = React.useCallback(
    (updater: (prev: BuilderExam | null) => BuilderExam | null): BuilderExam | null => {
      const next = updater(latestRef.current.exam)
      latestRef.current = { ...latestRef.current, exam: next }
      setExam((prev) => (prev === next ? prev : next))
      return next
    },
    []
  )

  const updateExam = React.useCallback(
    (patch: Partial<BuilderExam>) => {
      commitExamUpdate((prev) => (prev ? { ...prev, ...patch } : prev))
      markDirty()
    },
    [commitExamUpdate, markDirty]
  )

  const setOpenAtWithDirty = React.useCallback(
    (value: string) => {
      latestRef.current = { ...latestRef.current, openAt: value }
      setOpenAt(value)
      markDirty()
    },
    [markDirty]
  )

  const setCloseAtWithDirty = React.useCallback(
    (value: string) => {
      latestRef.current = { ...latestRef.current, closeAt: value }
      setCloseAt(value)
      markDirty()
    },
    [markDirty]
  )

  const getLatestSnapshot = React.useCallback(() => latestRef.current, [])
  const hasPendingSave = React.useCallback(
    () => saveTimer.current !== null || dirtyRef.current,
    []
  )
  const isDirty = React.useCallback(() => dirtyRef.current, [])
  const resetHydration = React.useCallback(() => {
    hydratedFor.current = null
  }, [])
  const requestResync = React.useCallback(() => {
    resyncPendingRef.current = true
  }, [])
  const markPublished = React.useCallback(() => {
    latestRef.current = { ...latestRef.current, status: "published" }
  }, [])
  const syncIssues = React.useCallback((nextIssues: Issue[]) => {
    issuesRef.current = nextIssues
  }, [])

  return {
    examQuery,
    updateMutation,
    publishMutation,
    exam,
    status,
    setStatus,
    openAt,
    closeAt,
    saveStatus,
    lastSavedAt,
    resources,
    setResources,
    attemptsCount,
    activeAttemptsCount,
    numbering,
    latestRef,
    getLatestSnapshot,
    hasPendingSave,
    isDirty,
    resetHydration,
    requestResync,
    markPublished,
    syncIssues,
    doSave,
    commitExamUpdate,
    markDirty,
    handleExplicitSave,
    confirmSave,
    updateExam,
    setOpenAtWithDirty,
    setCloseAtWithDirty,
  }
}
