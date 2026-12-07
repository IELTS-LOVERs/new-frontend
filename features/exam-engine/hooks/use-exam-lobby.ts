"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import { useMyAssignmentsQuery } from "@/hooks/use-assignments"
import {
  useAttemptResultQuery,
  useMyAttemptsQuery,
  useStartAttemptMutation,
} from "@/hooks/use-attempts"
import { requestFullscreenSafe } from "@/features/exam-engine/lib/fullscreen"
import { SOUND_CHECK_AUDIO_URL } from "@/features/exam-engine/lib/sound-check"
import { getExamDetailApi, type MyAttemptItem, type PracticeTimerMode } from "@/lib/api/attempts"
import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"
import { queryKeys } from "@/lib/api/query-keys"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import { SKILL_LABEL } from "@/lib/format"
import type {
  AttemptResult,
  CandidateExam,
  MyAssignment,
  PracticeCatalogItem,
  SkillType,
} from "@/lib/api/types"

export { SKILL_LABEL }

export interface SkillSectionSummary {
  parts: number
  questions: number
}

export interface ExamSectionsSummary {
  bySkill: Partial<Record<SkillType, SkillSectionSummary>>
  hasListening: boolean
  hasReading: boolean
  hasWriting: boolean
  hasSpeaking: boolean
  skillLabel: string
  totalQuestions: number
}

export function summarizeExamSections(exam: CandidateExam): ExamSectionsSummary {
  const bySkill: Partial<Record<SkillType, SkillSectionSummary>> = {}

  for (const sec of exam.sections) {
    const current = bySkill[sec.skill] ?? { parts: 0, questions: 0 }
    const groupQuestions = (sec.questionGroups ?? []).reduce(
      (sum, g) => sum + (g.questions?.length ?? 0),
      0
    )
    bySkill[sec.skill] = {
      parts: current.parts + 1,
      questions: current.questions + groupQuestions,
    }
  }

  const hasListening = Boolean(bySkill.listening)
  const hasReading = Boolean(bySkill.reading)
  const hasWriting = Boolean(bySkill.writing)
  const hasSpeaking = Boolean(bySkill.speaking)

  const skillsList: string[] = []
  if (hasListening) skillsList.push(SKILL_LABEL.listening)
  if (hasReading) skillsList.push(SKILL_LABEL.reading)
  if (hasWriting) skillsList.push(SKILL_LABEL.writing)
  if (hasSpeaking) skillsList.push(SKILL_LABEL.speaking)

  const totalQuestions =
    (bySkill.listening?.questions ?? 0) +
    (bySkill.reading?.questions ?? 0) +
    (bySkill.writing?.questions ?? 0) +
    (bySkill.speaking?.questions ?? 0)

  return {
    bySkill,
    hasListening,
    hasReading,
    hasWriting,
    hasSpeaking,
    skillLabel: skillsList.length > 0 ? skillsList.join(" · ") : "Tổng hợp",
    totalQuestions,
  }
}

export function isDeadlineOverdue(deadline: string | null | undefined): boolean {
  if (!deadline) return false
  const ms = new Date(deadline).getTime()
  return Number.isFinite(ms) && ms < Date.now()
}

export function isUnexpiredInProgress(attempt: MyAttemptItem): boolean {
  if (attempt.status !== "in_progress") return false
  const expiresMs = new Date(attempt.expiresAt).getTime()
  return Number.isFinite(expiresMs) && expiresMs > Date.now()
}

export function handleStartExamApiError(
  err: unknown,
  mode: "assignment" | "practice",
  onPremiumBlocked?: (message: string) => void
): void {
  const description = formatApiError(err, "Vui lòng thử lại.")
  if (err instanceof ApiError) {
    const code = err.code
    if (code === "PREMIUM_REQUIRED" && onPremiumBlocked) {
      onPremiumBlocked(description)
      return
    }
    if (code === "EXAM_NOT_OPENED") {
      toast.error("Đề thi chưa mở", { description })
      return
    }
    if (code === "EXAM_CLOSED" || code === "ASSIGNMENT_DEADLINE_PASSED") {
      toast.error("Đã quá hạn làm bài", { description })
      return
    }
    if (code === "ASSIGNMENT_MAX_ATTEMPTS_REACHED") {
      toast.error("Bạn đã dùng hết lượt làm bài", { description })
      return
    }
    if (
      code === "EXAM_NOT_PUBLISHED" ||
      code === "NOT_FOUND" ||
      code === "FORBIDDEN"
    ) {
      toast.error("Bài thi không khả dụng", { description })
      return
    }
    if (code === "PREMIUM_REQUIRED") {
      toast.error("Yêu cầu tài khoản Nâng cao", { description })
      return
    }
  }
  toast.error(
    mode === "practice" ? "Không thể bắt đầu bài luyện tập" : "Không thể bắt đầu bài thi",
    { description }
  )
}

export interface LobbySoundCheckState {
  isPlayingAudio: boolean
  hasTestedAudio: boolean
  toggleSoundCheck: () => void
}

export function useLobbySoundCheck(enabled = true): LobbySoundCheckState {
  const [isPlayingAudio, setIsPlayingAudio] = React.useState(false)
  const [hasTestedAudio, setHasTestedAudio] = React.useState(false)
  const [prevEnabled, setPrevEnabled] = React.useState(enabled)
  const audioRef = React.useRef<HTMLAudioElement | null>(null)

  if (prevEnabled !== enabled) {
    setPrevEnabled(enabled)
    if (!enabled) {
      setIsPlayingAudio(false)
    }
  }

  React.useEffect(() => {
    if (!enabled) {
      return
    }

    const audio = new Audio()
    audio.preload = "auto"
    audio.src = SOUND_CHECK_AUDIO_URL
    audio.onended = () => setIsPlayingAudio(false)
    audioRef.current = audio

    return () => {
      audio.pause()
      audio.currentTime = 0
      audioRef.current = null
    }
  }, [enabled])

  const toggleSoundCheck = React.useCallback(() => {
    const audio = audioRef.current
    if (!audio) return

    if (isPlayingAudio) {
      audio.pause()
      audio.currentTime = 0
      setIsPlayingAudio(false)
    } else {
      audio
        .play()
        .then(() => {
          setIsPlayingAudio(true)
          setHasTestedAudio(true)
        })
        .catch(() => {
          toast.error("Không thể phát âm thanh kiểm tra")
          setIsPlayingAudio(false)
        })
    }
  }, [isPlayingAudio])

  return { isPlayingAudio, hasTestedAudio, toggleSoundCheck }
}

export interface AssignmentStatusFlags {
  deadlinePassed: boolean
  isExpiredStatus: boolean
  isSubmittedStatus: boolean
  isInProgressStatus: boolean
  canRetake: boolean
  showExpiredResultError: boolean
  showDeadlineBlocked: boolean
  showExpiredBlocked: boolean
  showSubmittedCompleted: boolean
  showInProgress: boolean
  isBlockedOrCompleted: boolean
}

export function computeAssignmentStatusFlags(params: {
  assignment: MyAssignment
  result?: AttemptResult
  isLoadingResult: boolean
  isResultError: boolean
}): AssignmentStatusFlags {
  const { assignment, result, isLoadingResult, isResultError } = params
  const deadlinePassed = isDeadlineOverdue(assignment.deadline)
  const isExpiredStatus = assignment.submissionStatus === "expired"
  const isSubmittedStatus = assignment.submissionStatus === "submitted"
  const isInProgressStatus = assignment.submissionStatus === "in_progress"
  const canRetake = result?.canRetake === true

  const showExpiredResultError =
    !isLoadingResult &&
    !deadlinePassed &&
    isExpiredStatus &&
    Boolean(assignment.attemptId) &&
    isResultError
  const showDeadlineBlocked = !isLoadingResult && deadlinePassed
  const showExpiredBlocked =
    !isLoadingResult &&
    !deadlinePassed &&
    isExpiredStatus &&
    !showExpiredResultError &&
    !canRetake
  const showSubmittedCompleted =
    !isLoadingResult && !showDeadlineBlocked && isSubmittedStatus && !canRetake
  const showInProgress =
    !isLoadingResult && !showDeadlineBlocked && isInProgressStatus

  const isBlockedOrCompleted =
    showExpiredResultError ||
    showDeadlineBlocked ||
    showExpiredBlocked ||
    showSubmittedCompleted

  return {
    deadlinePassed,
    isExpiredStatus,
    isSubmittedStatus,
    isInProgressStatus,
    canRetake,
    showExpiredResultError,
    showDeadlineBlocked,
    showExpiredBlocked,
    showSubmittedCompleted,
    showInProgress,
    isBlockedOrCompleted,
  }
}

export interface UseAssignmentLobbyOptions {
  assignmentId: string
  assignmentOverride?: MyAssignment | null
  enabled?: boolean
  onNavigate?: (url: string) => void
}

export function useAssignmentLobby({
  assignmentId,
  assignmentOverride,
  enabled = true,
  onNavigate,
}: UseAssignmentLobbyOptions) {
  const router = useRouter()
  const shouldFetchAssignments = enabled && !assignmentOverride && Boolean(assignmentId)
  const myAssignmentsQuery = useMyAssignmentsQuery({}, shouldFetchAssignments)
  const startAttemptMutation = useStartAttemptMutation()
  const [agreedAssignmentId, setAgreedAssignmentId] = React.useState<string | null>(null)

  const hasAgreedRules = Boolean(assignmentId) && agreedAssignmentId === assignmentId
  const setHasAgreedRules = React.useCallback(
    (agreed: boolean) => {
      setAgreedAssignmentId(agreed && assignmentId ? assignmentId : null)
    },
    [assignmentId]
  )

  const assignment = React.useMemo(() => {
    if (assignmentOverride) return assignmentOverride
    return (myAssignmentsQuery.data ?? []).find((a) => a.id === assignmentId) ?? null
  }, [assignmentOverride, myAssignmentsQuery.data, assignmentId])

  const examQuery = useQuery({
    queryKey: queryKeys.exams.detail(assignment?.examId ?? ""),
    queryFn: () => getExamDetailApi(assignment!.examId),
    enabled: enabled && Boolean(assignment?.examId),
    staleTime: 60_000,
    retry: 0,
  })

  const shouldLoadResult = Boolean(
    enabled &&
      assignment &&
      assignment.attemptId &&
      (assignment.submissionStatus === "submitted" ||
        assignment.submissionStatus === "expired")
  )
  const resultQuery = useAttemptResultQuery(
    assignment?.attemptId ?? "",
    shouldLoadResult
  )

  const soundCheck = useLobbySoundCheck(enabled)

  const exam = examQuery.data ?? null
  const sectionSummary = React.useMemo(
    () => (exam ? summarizeExamSections(exam) : null),
    [exam]
  )

  const isLoading =
    (shouldFetchAssignments && myAssignmentsQuery.isLoading) ||
    (Boolean(assignment) && examQuery.isLoading)

  const isNotFound =
    shouldFetchAssignments && myAssignmentsQuery.isSuccess && !assignment
      ? "Không tìm thấy bài tập này trong danh sách của bạn."
      : null

  const loadError = examQuery.error
    ? formatApiError(examQuery.error, "Không tải được thông tin đề thi.")
    : null

  const errorMessage =
    shouldFetchAssignments && myAssignmentsQuery.isError
      ? formatApiError(myAssignmentsQuery.error, "Không tải được danh sách bài tập.")
      : (isNotFound ?? loadError)

  const canRetry =
    (shouldFetchAssignments && myAssignmentsQuery.isError) || Boolean(examQuery.error)

  const retryLoad = React.useCallback(() => {
    if (shouldFetchAssignments) void myAssignmentsQuery.refetch()
    if (assignment) void examQuery.refetch()
  }, [shouldFetchAssignments, myAssignmentsQuery, assignment, examQuery])

  const statusFlags = React.useMemo(() => {
    if (!assignment) return null
    return computeAssignmentStatusFlags({
      assignment,
      result: resultQuery.data,
      isLoadingResult: shouldLoadResult && resultQuery.isLoading,
      isResultError: shouldLoadResult && resultQuery.isError,
    })
  }, [
    assignment,
    resultQuery.data,
    shouldLoadResult,
    resultQuery.isLoading,
    resultQuery.isError,
  ])

  const handleStart = React.useCallback(async () => {
    if (!assignment || !exam) return
    try {
      if (exam.kind === "mock") {
        void requestFullscreenSafe("exam-start")
      }
      const result = await startAttemptMutation.mutateAsync({
        examId: assignment.examId,
        assignmentId: assignment.id,
      })
      const targetUrl = `/exam/${result.attemptId}`
      onNavigate?.(targetUrl)
      router.replace(targetUrl)
    } catch (err) {
      handleStartExamApiError(err, "assignment")
    }
  }, [assignment, exam, startAttemptMutation, onNavigate, router])

  return {
    assignment,
    exam,
    sectionSummary,
    result: resultQuery.data,
    isLoadingResult: shouldLoadResult && resultQuery.isLoading,
    isResultError: shouldLoadResult && resultQuery.isError,
    onRetryResult: () => void resultQuery.refetch(),
    statusFlags,
    hasAgreedRules,
    setHasAgreedRules,
    soundCheck,
    isLoading,
    errorMessage,
    canRetry,
    retryLoad,
    isPending: startAttemptMutation.isPending,
    handleStart,
  }
}

export interface UsePracticeLobbyOptions {
  examId: string
  initialPracticeMode?: "free" | "premium"
  previewItem?: PracticeCatalogItem | null
  enabled?: boolean
  onNavigate?: (url: string) => void
}

export function usePracticeLobby({
  examId,
  initialPracticeMode,
  previewItem,
  enabled = true,
  onNavigate,
}: UsePracticeLobbyOptions) {
  const router = useRouter()
  const startAttemptMutation = useStartAttemptMutation()
  const targetKey = `${examId}:${initialPracticeMode ?? ""}`
  const [blockedState, setBlockedState] = React.useState<{
    key: string
    message: string
  } | null>(null)
  const [modeState, setModeState] = React.useState<{
    key: string
    mode: "free" | "premium"
  } | null>(null)

  const premiumBlockedMessage =
    blockedState?.key === targetKey ? blockedState.message : null

  const setPremiumBlockedMessage = React.useCallback(
    (message: string | null) => {
      setBlockedState(message ? { key: targetKey, message } : null)
    },
    [targetKey]
  )

  const defaultPracticeMode: "free" | "premium" | undefined =
    ENABLE_PREMIUM_TIERS &&
    (initialPracticeMode === "free" || initialPracticeMode === "premium")
      ? initialPracticeMode
      : undefined

  const selectedPracticeMode: "free" | "premium" | undefined =
    modeState?.key === targetKey ? modeState.mode : defaultPracticeMode

  const setSelectedPracticeMode = React.useCallback(
    (mode: "free" | "premium" | undefined) => {
      if (mode === "free" || mode === "premium") {
        setModeState({ key: targetKey, mode })
      } else {
        setModeState(null)
      }
    },
    [targetKey]
  )

  const practiceMode: "free" | "premium" | undefined = ENABLE_PREMIUM_TIERS
    ? selectedPracticeMode
    : undefined

  const examQuery = useQuery({
    queryKey: queryKeys.exams.detail(examId),
    queryFn: () => getExamDetailApi(examId),
    enabled: enabled && Boolean(examId),
    staleTime: 60_000,
    retry: 0,
  })

  const myAttemptsQuery = useMyAttemptsQuery(
    { status: "in_progress", examId, limit: 5 },
    enabled && Boolean(examId)
  )

  const soundCheck = useLobbySoundCheck(enabled)

  const activeAttempts = (myAttemptsQuery.data?.items ?? []).filter(isUnexpiredInProgress)
  const activePracticeAttempt = activeAttempts.find((a) => !a.assignmentId) ?? null
  const conflictingAssignmentAttempt =
    activeAttempts.find((a) => Boolean(a.assignmentId)) ?? null

  const exam = examQuery.data ?? null
  const sectionSummary = React.useMemo(
    () => (exam ? summarizeExamSections(exam) : null),
    [exam]
  )

  const [timerState, setTimerState] = React.useState<{
    key: string
    mode: PracticeTimerMode
    customMinutes: number
  } | null>(null)

  const defaultMinutes = exam?.durationMinutes ?? 20
  const timerMode: PracticeTimerMode =
    timerState?.key === targetKey ? timerState.mode : "default"
  const customDurationMinutes =
    timerState?.key === targetKey ? timerState.customMinutes : defaultMinutes

  const setTimerMode = React.useCallback(
    (mode: PracticeTimerMode) => {
      setTimerState((prev) => ({
        key: targetKey,
        mode,
        customMinutes:
          prev?.key === targetKey ? prev.customMinutes : defaultMinutes,
      }))
    },
    [targetKey, defaultMinutes]
  )

  const setCustomDurationMinutes = React.useCallback(
    (minutes: number) => {
      const clamped = Math.min(300, Math.max(1, Math.round(minutes)))
      setTimerState((prev) => ({
        key: targetKey,
        mode: prev?.key === targetKey ? prev.mode : "custom",
        customMinutes: Number.isFinite(clamped) ? clamped : defaultMinutes,
      }))
    },
    [targetKey, defaultMinutes]
  )

  const isLoading = examQuery.isLoading
  const errorMessage = examQuery.error
    ? formatApiError(examQuery.error, "Không tải được thông tin bài luyện tập.")
    : null

  const retryLoad = React.useCallback(() => {
    void examQuery.refetch()
  }, [examQuery])

  const handleStart = React.useCallback(async () => {
    if (!exam) return
    setPremiumBlockedMessage(null)
    try {
      const result = await startAttemptMutation.mutateAsync({
        examId: exam.id,
        practiceMode,
        timerMode,
        ...(timerMode === "custom" ? { customDurationMinutes } : {}),
      })
      const targetUrl = `/exam/${result.attemptId}`
      onNavigate?.(targetUrl)
      router.replace(targetUrl)
    } catch (err) {
      handleStartExamApiError(err, "practice", (msg) => {
        setPremiumBlockedMessage(msg)
      })
    }
  }, [
    exam,
    practiceMode,
    timerMode,
    customDurationMinutes,
    startAttemptMutation,
    onNavigate,
    router,
    setPremiumBlockedMessage,
  ])

  return {
    exam,
    previewItem: previewItem ?? null,
    sectionSummary,
    practiceMode,
    setPracticeMode: setSelectedPracticeMode,
    timerMode,
    setTimerMode,
    customDurationMinutes,
    setCustomDurationMinutes,
    premiumBlockedMessage,
    clearPremiumBlocked: () => setPremiumBlockedMessage(null),
    activePracticeAttempt,
    conflictingAssignmentAttempt,
    soundCheck,
    isLoading,
    errorMessage,
    retryLoad,
    isPending: startAttemptMutation.isPending,
    handleStart,
  }
}

export type ExamLobbyHookOptions =
  | ({ kind: "assignment" } & UseAssignmentLobbyOptions)
  | ({ kind: "practice" } & UsePracticeLobbyOptions)

/**
 * Convenience wrapper for full-app consumers that need a single entry hook.
 * Dedicated pages with partial module mocks should prefer `useAssignmentLobby`
 * or `usePracticeLobby`.
 */
export function useExamLobby(options: ExamLobbyHookOptions) {
  const isAssignment = options.kind === "assignment"
  const assignmentLobby = useAssignmentLobby(
    isAssignment
      ? options
      : { assignmentId: "", enabled: false }
  )
  const practiceLobby = usePracticeLobby(
    !isAssignment
      ? options
      : { examId: "", enabled: false }
  )

  return isAssignment
    ? { kind: "assignment" as const, ...assignmentLobby }
    : { kind: "practice" as const, ...practiceLobby }
}
