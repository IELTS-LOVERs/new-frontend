"use client"

import * as React from "react"
import type { SpeakingRecordingMimeType, SpeechActivitySegment } from "@/lib/api/types"
import { createSpeakingRecorder, type SpeakingRecorderHandle } from "../lib/recorder"
import { MIC_CHECK_MIN_DBFS, VadTracker, calculateRmsDbFS } from "../lib/vad"

export interface RecorderOutput {
  blob: Blob
  mimeType: SpeakingRecordingMimeType
  durationMs: number
  speechActivity: SpeechActivitySegment[]
  chunkPrefix: string
  isSilentWarning: boolean
}

export interface UseRecorderOptions {
  attemptId: string
  deviceId?: string
}

export function useRecorder({ attemptId, deviceId }: UseRecorderOptions) {
  const [isRecording, setIsRecording] = React.useState(false)
  const [elapsedMs, setElapsedMs] = React.useState(0)
  const [analyser, setAnalyser] = React.useState<AnalyserNode | null>(null)
  const [currentDbFS, setCurrentDbFS] = React.useState(-100)
  const [error, setError] = React.useState<string | null>(null)

  const streamRef = React.useRef<MediaStream | null>(null)
  const recorderRef = React.useRef<SpeakingRecorderHandle | null>(null)
  const audioCtxRef = React.useRef<AudioContext | null>(null)
  const vadRef = React.useRef(new VadTracker({ speechThresholdDb: MIC_CHECK_MIN_DBFS }))
  const rafRef = React.useRef<number | null>(null)
  const tickRef = React.useRef<ReturnType<typeof setInterval> | null>(null)
  const startedAtRef = React.useRef(0)
  const mountedRef = React.useRef(false)
  const requestIdRef = React.useRef(0)

  const cleanupMedia = React.useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (tickRef.current) {
      clearInterval(tickRef.current)
      tickRef.current = null
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop()
      }
      streamRef.current = null
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {})
      audioCtxRef.current = null
    }
    if (mountedRef.current) {
      setAnalyser(null)
      setCurrentDbFS(-100)
    }
  }, [])

  React.useEffect(() => {
    mountedRef.current = true
    const reqIdRef = requestIdRef
    return () => {
      mountedRef.current = false
      reqIdRef.current++
      const handle = recorderRef.current
      recorderRef.current = null
      // Keep saved chunks available if the user leaves during a recording.
      void handle?.stop().catch(() => {})
      cleanupMedia()
    }
  }, [cleanupMedia])

  React.useEffect(() => () => { requestIdRef.current++ }, [deviceId, attemptId])

  const startRecording = React.useCallback(
    async (questionId: string, take: number, persistChunks = true) => {
      if (recorderRef.current) return true
      const requestId = ++requestIdRef.current
      const isCurrent = () => mountedRef.current && requestIdRef.current === requestId
      setError(null)
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        const msg = "Thiết bị không hỗ trợ ghi âm."
        setError(msg)
        throw new Error(msg)
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      }).catch((error: unknown) => {
        if (isCurrent()) throw error
        return null
      })
      if (!stream) return false
      if (!isCurrent()) {
        stream.getTracks().forEach((track) => track.stop())
        return false
      }
      streamRef.current = stream
      vadRef.current.reset()

      try {
      const AudioContextCtor =
        typeof window !== "undefined"
          ? window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext })
              .webkitAudioContext
          : undefined

      if (AudioContextCtor) {
        const ctx = new AudioContextCtor()
        audioCtxRef.current = ctx
        const source = ctx.createMediaStreamSource(stream)
        const node = ctx.createAnalyser()
        node.fftSize = 1024
        source.connect(node)
        setAnalyser(node)

        const buf = new Float32Array(node.fftSize)
        const loop = () => {
          if (!audioCtxRef.current || !streamRef.current) return
          node.getFloatTimeDomainData(buf)
          const db = calculateRmsDbFS(buf)
          setCurrentDbFS(db)
          vadRef.current.pushSample(db, Date.now() - startedAtRef.current)
          rafRef.current = requestAnimationFrame(loop)
        }
        startedAtRef.current = Date.now()
        rafRef.current = requestAnimationFrame(loop)
      } else {
        startedAtRef.current = Date.now()
      }

      const handle = createSpeakingRecorder({
        stream,
        attemptId,
        questionId,
        take,
        persistChunks,
        onError: (err) => { if (isCurrent()) setError(err.message) },
      })
      recorderRef.current = handle
      await handle.start()
      if (!isCurrent()) return false

      setElapsedMs(0)
      setIsRecording(true)
      tickRef.current = setInterval(() => {
        setElapsedMs(Date.now() - startedAtRef.current)
      }, 200)
      return true
      } catch (error) {
        if (!isCurrent()) return false
        recorderRef.current = null
        cleanupMedia()
        throw error
      }
    },
    [attemptId, cleanupMedia, deviceId]
  )

  const stopRecording = React.useCallback(async (): Promise<RecorderOutput | null> => {
    requestIdRef.current++
    const handle = recorderRef.current
    if (!handle) {
      cleanupMedia()
      setIsRecording(false)
      return null
    }
    recorderRef.current = null
    const raw = await handle.stop()
    const totalMs = Math.max(raw.durationMs, Date.now() - startedAtRef.current)
    const speechActivity = vadRef.current.finalize(totalMs)
    cleanupMedia()
    setIsRecording(false)
    setElapsedMs(totalMs)

    return {
      blob: raw.blob,
      mimeType: raw.mimeType,
      durationMs: totalMs,
      speechActivity,
      chunkPrefix: raw.chunkPrefix,
      isSilentWarning: totalMs < 500 || speechActivity.length === 0,
    }
  }, [cleanupMedia])

  const cancelRecording = React.useCallback(async () => {
    requestIdRef.current++
    const handle = recorderRef.current
    recorderRef.current = null
    if (handle) {
      await handle.discard()
    }
    cleanupMedia()
    setIsRecording(false)
    setElapsedMs(0)
  }, [cleanupMedia])

  return {
    isRecording,
    elapsedMs,
    analyser,
    currentDbFS,
    error,
    startRecording,
    stopRecording,
    cancelRecording,
  }
}
