"use client"

import * as React from "react"
import { get, set } from "idb-keyval"
import { updateLessonProgressApi } from "@/lib/api/lesson"
import type {
  LessonProgressDto,
  LessonStepKey,
  UpdateLessonProgressPayload,
} from "@/lib/api/types"

export type LessonSyncStatus = "idle" | "saving" | "saved" | "unsynced"

interface LessonOfflineDraft {
  dirty: boolean
  completedSteps: LessonStepKey[]
  dictationAnswers: Record<string, string>
  postVocabularyAnswers: Record<string, string>
  summaryText: string
  summaryUsedCardIds: string[]
  updatedAt: number
}

const idbKey = (attemptId: string) => `lesson:${attemptId}`
const DEBOUNCE_MS = 800

export interface UseLessonProgressOptions {
  attemptId: string
  serverProgress?: LessonProgressDto | null
  readOnly?: boolean
}

export function useLessonProgress({
  attemptId,
  serverProgress,
  readOnly = false,
}: UseLessonProgressOptions) {
  const [hydrated, setHydrated] = React.useState(false)
  const [syncStatus, setSyncStatus] = React.useState<LessonSyncStatus>("idle")

  const [currentStep, setCurrentStepState] = React.useState<LessonStepKey>(
    serverProgress?.currentStep ?? "resources"
  )
  const [completedSteps, setCompletedSteps] = React.useState<LessonStepKey[]>(
    serverProgress?.completedSteps ?? []
  )
  const [dictationAnswers, setDictationAnswersState] = React.useState<
    Record<string, string>
  >(serverProgress?.dictation?.answers ?? {})
  const [postVocabularyAnswers, setPostVocabularyAnswersState] = React.useState<
    Record<string, string>
  >(serverProgress?.postVocabulary?.answers ?? {})
  const [summaryText, setSummaryTextState] = React.useState<string>(
    serverProgress?.postVocabulary?.summaryText ?? ""
  )
  const [summaryUsedCardIds, setSummaryUsedCardIdsState] = React.useState<
    string[]
  >(serverProgress?.postVocabulary?.summaryUsedCardIds ?? [])
  const [completedAt, setCompletedAt] = React.useState<string | null>(
    serverProgress?.completedAt ?? null
  )

  const stateRef = React.useRef({
    completedSteps,
    dictationAnswers,
    postVocabularyAnswers,
    summaryText,
    summaryUsedCardIds,
  })
  React.useLayoutEffect(() => {
    stateRef.current = {
      completedSteps,
      dictationAnswers,
      postVocabularyAnswers,
      summaryText,
      summaryUsedCardIds,
    }
  }, [
    completedSteps,
    dictationAnswers,
    postVocabularyAnswers,
    summaryText,
    summaryUsedCardIds,
  ])

  const pendingPatchRef = React.useRef<UpdateLessonProgressPayload>({})
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const hydratedAttemptRef = React.useRef<string | null>(null)

  const writeDraft = React.useCallback(
    async (dirty: boolean, snapshot = stateRef.current) => {
      try {
        const draft: LessonOfflineDraft = {
          dirty,
          completedSteps: snapshot.completedSteps,
          dictationAnswers: snapshot.dictationAnswers,
          postVocabularyAnswers: snapshot.postVocabularyAnswers,
          summaryText: snapshot.summaryText,
          summaryUsedCardIds: snapshot.summaryUsedCardIds,
          updatedAt: Date.now(),
        }
        await set(idbKey(attemptId), draft)
      } catch {
        // Ignore IndexedDB quota/private-mode errors
      }
    },
    [attemptId]
  )

  const flush = React.useCallback(
    async (overridePayload?: UpdateLessonProgressPayload) => {
      if (readOnly || !attemptId) return
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }

      const payload: UpdateLessonProgressPayload = {
        ...pendingPatchRef.current,
        ...overridePayload,
      }
      pendingPatchRef.current = {}

      if (Object.keys(payload).length === 0) return

      setSyncStatus("saving")
      try {
        const res = await updateLessonProgressApi(attemptId, payload)
        setCompletedSteps(res.progress.completedSteps)
        setCompletedAt(res.progress.completedAt)
        setSyncStatus("saved")
        await writeDraft(false, {
          ...stateRef.current,
          completedSteps: res.progress.completedSteps,
        })
      } catch {
        // Restore payload to pending queue so next sync retries
        pendingPatchRef.current = {
          ...payload,
          ...pendingPatchRef.current,
        }
        setSyncStatus("unsynced")
        await writeDraft(true)
      }
    },
    [attemptId, readOnly, writeDraft]
  )

  const scheduleSync = React.useCallback(
    (patch: UpdateLessonProgressPayload) => {
      if (readOnly) return
      pendingPatchRef.current = {
        ...pendingPatchRef.current,
        ...patch,
        ...(patch.dictationAnswers
          ? {
              dictationAnswers: {
                ...(pendingPatchRef.current.dictationAnswers ?? {}),
                ...patch.dictationAnswers,
              },
            }
          : {}),
        ...(patch.postVocabularyAnswers
          ? {
              postVocabularyAnswers: {
                ...(pendingPatchRef.current.postVocabularyAnswers ?? {}),
                ...patch.postVocabularyAnswers,
              },
            }
          : {}),
      }

      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => {
        void flush()
      }, DEBOUNCE_MS)
    },
    [flush, readOnly]
  )

  // Hydrate from serverProgress + IndexedDB (dirty draft wins on F5)
  React.useEffect(() => {
    if (!attemptId || !serverProgress) return
    if (hydratedAttemptRef.current === attemptId) return
    hydratedAttemptRef.current = attemptId

    let cancelled = false
    const hydrate = async () => {
      let draft: LessonOfflineDraft | undefined
      try {
        draft = await get<LessonOfflineDraft>(idbKey(attemptId))
      } catch {
        draft = undefined
      }
      if (cancelled) return

      // currentStep always takes server value on recovery (02 §7)
      setCurrentStepState(serverProgress.currentStep)
      setCompletedAt(serverProgress.completedAt)

      if (draft?.dirty && !readOnly) {
        const mergedCompleted = Array.from(
          new Set([
            ...(serverProgress.completedSteps ?? []),
            ...(draft.completedSteps ?? []),
          ])
        )
        const mergedDictation = {
          ...(serverProgress.dictation?.answers ?? {}),
          ...(draft.dictationAnswers ?? {}),
        }
        const mergedPost = {
          ...(serverProgress.postVocabulary?.answers ?? {}),
          ...(draft.postVocabularyAnswers ?? {}),
        }
        const mergedSummary =
          draft.summaryText !== undefined
            ? draft.summaryText
            : (serverProgress.postVocabulary?.summaryText ?? "")
        const mergedUsedCards =
          draft.summaryUsedCardIds ??
          serverProgress.postVocabulary?.summaryUsedCardIds ??
          []

        setCompletedSteps(mergedCompleted)
        setDictationAnswersState(mergedDictation)
        setPostVocabularyAnswersState(mergedPost)
        setSummaryTextState(mergedSummary)
        setSummaryUsedCardIdsState(mergedUsedCards)
        setSyncStatus("unsynced")
        setHydrated(true)

        void flush({
          dictationAnswers: mergedDictation,
          postVocabularyAnswers: mergedPost,
          summaryText: mergedSummary,
          summaryUsedCardIds: mergedUsedCards,
        })
      } else {
        setCompletedSteps(serverProgress.completedSteps ?? [])
        setDictationAnswersState(serverProgress.dictation?.answers ?? {})
        setPostVocabularyAnswersState(serverProgress.postVocabulary?.answers ?? {})
        setSummaryTextState(serverProgress.postVocabulary?.summaryText ?? "")
        setSummaryUsedCardIdsState(
          serverProgress.postVocabulary?.summaryUsedCardIds ?? []
        )
        setHydrated(true)
      }
    }

    void hydrate()
    return () => {
      cancelled = true
    }
  }, [attemptId, serverProgress, readOnly, flush])

  React.useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [])

  const setDictationAnswer = React.useCallback(
    (key: string, value: string) => {
      setDictationAnswersState((prev) => {
        const next = { ...prev, [key]: value }
        const snapshot = { ...stateRef.current, dictationAnswers: next }
        stateRef.current = snapshot
        void writeDraft(true, snapshot)
        return next
      })
      scheduleSync({ dictationAnswers: { [key]: value } })
    },
    [scheduleSync, writeDraft]
  )

  const resetDictationAnswers = React.useCallback(
    (keys: string[]) => {
      const cleared: Record<string, string> = {}
      for (const k of keys) cleared[k] = ""
      setDictationAnswersState(cleared)
      const snapshot = { ...stateRef.current, dictationAnswers: cleared }
      stateRef.current = snapshot
      void writeDraft(true, snapshot)
      void flush({ dictationAnswers: cleared })
    },
    [flush, writeDraft]
  )

  const setPostVocabularyAnswer = React.useCallback(
    (key: string, value: string) => {
      setPostVocabularyAnswersState((prev) => {
        const next = { ...prev, [key]: value }
        const snapshot = { ...stateRef.current, postVocabularyAnswers: next }
        stateRef.current = snapshot
        void writeDraft(true, snapshot)
        return next
      })
      scheduleSync({ postVocabularyAnswers: { [key]: value } })
    },
    [scheduleSync, writeDraft]
  )

  const setSummaryText = React.useCallback(
    (text: string) => {
      setSummaryTextState(text)
      const snapshot = { ...stateRef.current, summaryText: text }
      stateRef.current = snapshot
      void writeDraft(true, snapshot)
      scheduleSync({ summaryText: text })
    },
    [scheduleSync, writeDraft]
  )

  const setSummaryUsedCardIds = React.useCallback(
    (cardIds: string[]) => {
      setSummaryUsedCardIdsState(cardIds)
      const snapshot = { ...stateRef.current, summaryUsedCardIds: cardIds }
      stateRef.current = snapshot
      void writeDraft(true, snapshot)
      scheduleSync({ summaryUsedCardIds: cardIds })
    },
    [scheduleSync, writeDraft]
  )

  const setCurrentStep = React.useCallback(
    (step: LessonStepKey) => {
      setCurrentStepState(step)
      if (!readOnly) {
        void flush({ currentStep: step })
      }
    },
    [flush, readOnly]
  )

  const markStepCompleted = React.useCallback(
    async (step: LessonStepKey) => {
      setCompletedSteps((prev) =>
        prev.includes(step) ? prev : [...prev, step]
      )
      if (!readOnly) {
        await flush({ completedStep: step })
      }
    },
    [flush, readOnly]
  )

  return {
    hydrated,
    syncStatus,
    currentStep,
    completedSteps,
    completedAt,
    dictationAnswers,
    postVocabularyAnswers,
    summaryText,
    summaryUsedCardIds,
    setDictationAnswer,
    resetDictationAnswers,
    setPostVocabularyAnswer,
    setSummaryText,
    setSummaryUsedCardIds,
    setCurrentStep,
    markStepCompleted,
    flush,
  }
}
