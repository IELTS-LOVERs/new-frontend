"use client"

import * as React from "react"
import type { WritingTelemetryDelta } from "@/lib/api/types"

const ACTIVITY_IDLE_MS = 60_000
const TICK_MS = 1_000
const BURST_WINDOW_MS = 2_000
const BURST_MIN_WORDS = 40

interface TelemetryBucket {
  activeWritingMsDelta: number
  keystrokesDelta: number
  blockedPasteCountDelta: number
  suspectedInsertCountDelta: number
  structuredModeMsDelta: number
}

function emptyBucket(): TelemetryBucket {
  return {
    activeWritingMsDelta: 0,
    keystrokesDelta: 0,
    blockedPasteCountDelta: 0,
    suspectedInsertCountDelta: 0,
    structuredModeMsDelta: 0,
  }
}

export interface UseWritingTelemetryOptions {
  questionId: string | null | undefined
  editorMode: "free" | "structured"
  enabled?: boolean
}

export function useWritingTelemetry({
  questionId,
  editorMode,
  enabled = true,
}: UseWritingTelemetryOptions) {
  const [activeWritingMsTotal, setActiveWritingMsTotal] = React.useState(0)
  const bucketsRef = React.useRef<Record<string, TelemetryBucket>>({})
  const lastActivityAtRef = React.useRef<number | null>(null)
  const wordSnapshotsRef = React.useRef<Record<string, { count: number; at: number }>>({})
  const isVisibleRef = React.useRef<boolean>(
    typeof document !== "undefined" ? !document.hidden : true
  )
  const editorModeRef = React.useRef(editorMode)
  const questionIdRef = React.useRef(questionId)
  const enabledRef = React.useRef(enabled)

  React.useLayoutEffect(() => {
    editorModeRef.current = editorMode
    questionIdRef.current = questionId
    enabledRef.current = enabled
  }, [editorMode, questionId, enabled])

  const getBucket = React.useCallback((qId: string): TelemetryBucket => {
    if (!bucketsRef.current[qId]) {
      bucketsRef.current[qId] = emptyBucket()
    }
    return bucketsRef.current[qId]
  }, [])

  React.useEffect(() => {
    if (typeof document === "undefined") return
    isVisibleRef.current = !document.hidden
    const onVisibility = () => {
      isVisibleRef.current = !document.hidden
    }
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [])

  React.useEffect(() => {
    if (!enabled) return
    const timer = setInterval(() => {
      const qId = questionIdRef.current
      if (!enabledRef.current || !qId) return
      if (!isVisibleRef.current) return
      const lastAt = lastActivityAtRef.current
      if (lastAt === null) return
      if (Date.now() - lastAt > ACTIVITY_IDLE_MS) return

      const bucket = getBucket(qId)
      bucket.activeWritingMsDelta += TICK_MS
      if (editorModeRef.current === "structured") {
        bucket.structuredModeMsDelta += TICK_MS
      }
      setActiveWritingMsTotal((prev) => prev + TICK_MS)
    }, TICK_MS)

    return () => clearInterval(timer)
  }, [enabled, getBucket])

  const recordKeystroke = React.useCallback(() => {
    const qId = questionIdRef.current
    if (!enabledRef.current || !qId) return
    lastActivityAtRef.current = Date.now()
    const bucket = getBucket(qId)
    bucket.keystrokesDelta += 1
  }, [getBucket])

  const recordBlockedPaste = React.useCallback(() => {
    const qId = questionIdRef.current
    if (!enabledRef.current || !qId) return
    const bucket = getBucket(qId)
    bucket.blockedPasteCountDelta += 1
  }, [getBucket])

  const recordWordCountChange = React.useCallback(
    (newWordCount: number, opts?: { programmatic?: boolean; skipBaseline?: boolean }) => {
      const qId = questionIdRef.current
      if (!enabledRef.current || !qId) return
      const now = Date.now()
      const prev = wordSnapshotsRef.current[qId]
      wordSnapshotsRef.current[qId] = { count: newWordCount, at: now }

      if (!prev || opts?.skipBaseline || opts?.programmatic) {
        return
      }
      const deltaWords = newWordCount - prev.count
      const deltaTime = now - prev.at
      if (deltaWords >= BURST_MIN_WORDS && deltaTime < BURST_WINDOW_MS) {
        const bucket = getBucket(qId)
        bucket.suspectedInsertCountDelta += 1
      }
    },
    [getBucket]
  )

  const consumeDeltas = React.useCallback((): WritingTelemetryDelta[] => {
    const out: WritingTelemetryDelta[] = []
    for (const [qId, bucket] of Object.entries(bucketsRef.current)) {
      if (
        bucket.activeWritingMsDelta === 0 &&
        bucket.keystrokesDelta === 0 &&
        bucket.blockedPasteCountDelta === 0 &&
        bucket.suspectedInsertCountDelta === 0 &&
        bucket.structuredModeMsDelta === 0
      ) {
        continue
      }
      out.push({
        questionId: qId,
        ...(bucket.activeWritingMsDelta > 0
          ? { activeWritingMsDelta: bucket.activeWritingMsDelta }
          : {}),
        ...(bucket.keystrokesDelta > 0 ? { keystrokesDelta: bucket.keystrokesDelta } : {}),
        ...(bucket.blockedPasteCountDelta > 0
          ? { blockedPasteCountDelta: bucket.blockedPasteCountDelta }
          : {}),
        ...(bucket.suspectedInsertCountDelta > 0
          ? { suspectedInsertCountDelta: bucket.suspectedInsertCountDelta }
          : {}),
        ...(bucket.structuredModeMsDelta > 0
          ? { structuredModeMsDelta: bucket.structuredModeMsDelta }
          : {}),
      })
      bucketsRef.current[qId] = emptyBucket()
    }
    return out
  }, [])

  const restoreDeltas = React.useCallback(
    (deltas: WritingTelemetryDelta[]) => {
      for (const d of deltas) {
        const bucket = getBucket(d.questionId)
        bucket.activeWritingMsDelta += d.activeWritingMsDelta ?? 0
        bucket.keystrokesDelta += d.keystrokesDelta ?? 0
        bucket.blockedPasteCountDelta += d.blockedPasteCountDelta ?? 0
        bucket.suspectedInsertCountDelta += d.suspectedInsertCountDelta ?? 0
        bucket.structuredModeMsDelta += d.structuredModeMsDelta ?? 0
      }
    },
    [getBucket]
  )

  return {
    activeWritingMs: activeWritingMsTotal,
    activeWritingSeconds: Math.floor(activeWritingMsTotal / 1000),
    recordKeystroke,
    recordBlockedPaste,
    recordWordCountChange,
    consumeDeltas,
    restoreDeltas,
  }
}
