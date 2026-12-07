"use client"

import * as React from "react"
import { useExamSessionStore } from "@/stores/exam-session.store"
import { saveAttemptAnswersApi, type SaveAnswersPayload } from "@/lib/api/attempts"
import type { WritingTelemetryDelta } from "@/lib/api/types"
import { saveAttemptSnapshot } from "../lib/idb"
import { ApiError } from "@/lib/api/client"

export interface UseAutosaveOptions {
  /**
   * FIX-10: called once when the server reports the attempt is already over
   * (EXAM_EXPIRED / EXAM_ALREADY_SUBMITTED). The exam page uses this to trigger
   * the real submit/redirect flow instead of getting stuck on "Đang nộp…".
   */
  onFatal?: () => void
  consumeWritingTelemetry?: () => WritingTelemetryDelta[]
  restoreWritingTelemetry?: (deltas: WritingTelemetryDelta[]) => void
}

/**
 * Autosave pipeline:
 * - onChange → ghi store + IndexedDB (ngay, không throttle)
 * - debounce 2s → flush batch dirty answers lên server
 * - Tối đa 10s kể từ thay đổi đầu tiên
 * - Retry backoff 2s/4s/8s/... tối đa 30s khi lỗi mạng/5xx
 * - 429: chờ 10s
 * - EXAM_EXPIRED / EXAM_ALREADY_SUBMITTED: dừng autosave, chuyển phase + onFatal()
 */
export function useAutosave(
  attemptId: string | null,
  options: UseAutosaveOptions = {}
) {
  const answers = useExamSessionStore((s) => s.answers)
  const phase = useExamSessionStore((s) => s.phase)
  const flagged = useExamSessionStore((s) => s.flagged)
  const setSaveStatus = useExamSessionStore((s) => s.setSaveStatus)
  const markAnswersSynced = useExamSessionStore((s) => s.markAnswersSynced)
  const resyncTimer = useExamSessionStore((s) => s.resyncTimer)
  const setPhase = useExamSessionStore((s) => s.setPhase)
  const highlights = useExamSessionStore((s) => s.highlights)

  const inFlightRef = React.useRef(false)
  const flushAgainRef = React.useRef(false)
  const debounceTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const retryTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const snapshotTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const isUnmountedRef = React.useRef(false)
  const firstChangeAtRef = React.useRef<number | null>(null)
  const retryDelayRef = React.useRef(2000)
  const flushRef = React.useRef<(options?: { keepalive?: boolean }) => Promise<void>>(
    async () => {}
  )
  const onFatalRef = React.useRef<(() => void) | undefined>(options.onFatal)
  const consumeTelemetryRef = React.useRef(options.consumeWritingTelemetry)
  const restoreTelemetryRef = React.useRef(options.restoreWritingTelemetry)

  const clearRetryTimer = React.useCallback(() => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current)
      retryTimerRef.current = null
    }
  }, [])

  React.useEffect(() => {
    isUnmountedRef.current = false
    return () => {
      isUnmountedRef.current = true
      clearRetryTimer()
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
        debounceTimerRef.current = null
      }
    }
  }, [clearRetryTimer])

  React.useEffect(() => {
    if (phase === "finished") {
      clearRetryTimer()
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
        debounceTimerRef.current = null
      }
      if (snapshotTimeoutRef.current) {
        clearTimeout(snapshotTimeoutRef.current)
        snapshotTimeoutRef.current = null
      }
      flushAgainRef.current = false
    }
  }, [phase, clearRetryTimer])

  // Keep the latest callback without writing to the ref during render.
  React.useEffect(() => {
    onFatalRef.current = options.onFatal
    consumeTelemetryRef.current = options.consumeWritingTelemetry
    restoreTelemetryRef.current = options.restoreWritingTelemetry
  }, [options.onFatal, options.consumeWritingTelemetry, options.restoreWritingTelemetry])

  async function flush(flushOptions?: { keepalive?: boolean }) {
    if (!attemptId) return
    if (inFlightRef.current) {
      flushAgainRef.current = true
      return
    }
    if (useExamSessionStore.getState().phase === "finished") {
      clearRetryTimer()
      flushAgainRef.current = false
      return
    }

    clearRetryTimer()

    const state = useExamSessionStore.getState()
    const dirtyEntries = Object.entries(state.answers).filter(([, a]) => a.dirty)
    const telemetryDeltas = consumeTelemetryRef.current?.() ?? []
    if (dirtyEntries.length === 0 && telemetryDeltas.length === 0) {
      setSaveStatus(state.lastSavedAt ? "saved" : "idle")
      return
    }

    inFlightRef.current = true
    setSaveStatus("saving")
    const sentAt = Date.now()
    const payload: SaveAnswersPayload = {
      answers: dirtyEntries.map(([questionId, a]) => ({ questionId, value: a.value })),
      ...(telemetryDeltas.length > 0 ? { writingTelemetry: telemetryDeltas } : {}),
    }
    const sentIds = dirtyEntries.map(([id]) => id)

    try {
      const res = flushOptions?.keepalive
        ? await saveAttemptAnswersApi(attemptId, payload, { keepalive: true })
        : await saveAttemptAnswersApi(attemptId, payload)
      clearRetryTimer()
      markAnswersSynced(sentIds, sentAt)
      resyncTimer(res.serverRemainingSeconds)
      setSaveStatus("saved")
      retryDelayRef.current = 2000
      firstChangeAtRef.current = null
    } catch (err) {
      if (telemetryDeltas.length > 0) {
        restoreTelemetryRef.current?.(telemetryDeltas)
      }
      if (err instanceof ApiError) {
        if (err.code === "EXAM_EXPIRED" || err.code === "EXAM_ALREADY_SUBMITTED") {
          clearRetryTimer()
          if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current)
            debounceTimerRef.current = null
          }
          flushAgainRef.current = false
          setPhase("submitting")
          inFlightRef.current = false
          // FIX-10: hand control back to the page so it can finalize/redirect.
          onFatalRef.current?.()
          return
        }
        if (err.status === 429) {
          retryDelayRef.current = 10_000
        } else if (err.status >= 500 || err.status === 0) {
          setSaveStatus("offline")
        } else {
          setSaveStatus("error")
        }
      } else {
        setSaveStatus("offline")
      }
      // Chỉ retry với lỗi tạm thời (mạng rớt status 0, server 5xx, rate limit 429)
      const isTransient =
        !(err instanceof ApiError) ||
        err.status === 0 ||
        err.status === 429 ||
        err.status >= 500

      if (
        isTransient &&
        !isUnmountedRef.current &&
        !flushAgainRef.current &&
        useExamSessionStore.getState().phase !== "finished"
      ) {
        const delay = retryDelayRef.current
        retryDelayRef.current = Math.min(delay * 2, 30_000)
        clearRetryTimer()
        retryTimerRef.current = setTimeout(() => {
          retryTimerRef.current = null
          if (
            isUnmountedRef.current ||
            useExamSessionStore.getState().phase === "finished"
          ) {
            return
          }
          void flushRef.current()
        }, delay)
      }
    } finally {
      inFlightRef.current = false
      if (
        flushAgainRef.current &&
        !isUnmountedRef.current &&
        useExamSessionStore.getState().phase !== "finished"
      ) {
        flushAgainRef.current = false
        clearRetryTimer()
        void flushRef.current()
      } else {
        flushAgainRef.current = false
      }
    }
  }

  React.useEffect(() => {
    flushRef.current = flush
  })

  // Khi answers thay đổi → debounce 2s; nếu đã 10s kể từ thay đổi đầu tiên → flush ngay
  React.useEffect(() => {
    if (phase !== "active" && phase !== "offline") return
    const dirtyCount = Object.values(answers).filter((a) => a.dirty).length
    if (dirtyCount === 0) return

    const now = Date.now()
    if (firstChangeAtRef.current === null) firstChangeAtRef.current = now

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)

    const elapsed = now - firstChangeAtRef.current
    const wait = elapsed >= 10_000 ? 0 : 2_000

    debounceTimerRef.current = setTimeout(() => {
      void flushRef.current()
    }, wait)

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
    }
  }, [answers, phase])

  // FIX-06: ghi snapshot vào IndexedDB với leading-edge + trailing throttle 300ms:
  // nhịp gõ đầu tiên ghi ngay lập tức (đảm bảo F5/đóng tab tức thì vẫn còn data),
  // các nhịp gõ liên tiếp trong 300ms được gộp lại giảm tải IndexedDB I/O.
  const isMountedRef = React.useRef(false)
  const lastSnapshotAtRef = React.useRef(-Infinity)

  React.useEffect(() => {
    if (!attemptId) return
    if (!isMountedRef.current) {
      isMountedRef.current = true
      return
    }
    if (useExamSessionStore.getState().phase === "finished") return

    const now = Date.now()
    const elapsed = now - lastSnapshotAtRef.current

    const persistSnapshot = () => {
      if (useExamSessionStore.getState().phase === "finished") return
      lastSnapshotAtRef.current = Date.now()
      const state = useExamSessionStore.getState()
      void saveAttemptSnapshot(attemptId, {
        answers: state.answers,
        flagged: state.flagged,
        highlights: state.highlights,
        savedAt: Date.now(),
      })
    }

    if (elapsed >= 300) {
      if (snapshotTimeoutRef.current) {
        clearTimeout(snapshotTimeoutRef.current)
        snapshotTimeoutRef.current = null
      }
      persistSnapshot()
    } else if (!snapshotTimeoutRef.current) {
      snapshotTimeoutRef.current = setTimeout(() => {
        snapshotTimeoutRef.current = null
        persistSnapshot()
      }, 300 - elapsed)
    }
  }, [answers, highlights, flagged, attemptId])

  // Flush pending trailing snapshot synchronously on unmount or attemptId change.
  React.useEffect(() => {
    if (!attemptId) return
    return () => {
      if (snapshotTimeoutRef.current) {
        clearTimeout(snapshotTimeoutRef.current)
        snapshotTimeoutRef.current = null
        const state = useExamSessionStore.getState()
        if (state.phase !== "finished") {
          void saveAttemptSnapshot(attemptId, {
            answers: state.answers,
            flagged: state.flagged,
            highlights: state.highlights,
            savedAt: Date.now(),
          })
        }
      }
    }
  }, [attemptId])

  // flush khi tab ẩn / đóng
  React.useEffect(() => {
    if (!attemptId) return
    const onVisibility = () => {
      if (document.visibilityState === "hidden") void flushRef.current()
    }
    // FIX-06: keepalive keeps the authenticated request alive through unload
    // (unlike sendBeacon it can still send the Authorization header).
    const onPageHide = () => void flushRef.current({ keepalive: true })
    document.addEventListener("visibilitychange", onVisibility)
    window.addEventListener("pagehide", onPageHide)
    return () => {
      document.removeEventListener("visibilitychange", onVisibility)
      window.removeEventListener("pagehide", onPageHide)
    }
  }, [attemptId])

  return { flush }
}
