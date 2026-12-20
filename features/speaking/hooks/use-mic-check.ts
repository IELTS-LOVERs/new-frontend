"use client"

import * as React from "react"
import {
  MIC_CHECK_MIN_DBFS,
  MIC_CHECK_REQUIRED_MS,
  VadTracker,
  calculateRmsDbFS,
} from "../lib/vad"
import { pickSupportedAudioMime } from "../lib/recorder"

export type MicCheckErrorType = "NotAllowedError" | "NotFoundError" | "OtherError" | null
export type MicCheckStatus = "idle" | "requesting" | "ready" | "error"

export interface UseMicCheckReturn {
  status: MicCheckStatus
  errorType: MicCheckErrorType
  errorMessage: string | null
  devices: MediaDeviceInfo[]
  selectedDeviceId: string
  setSelectedDeviceId: (deviceId: string) => void
  analyser: AnalyserNode | null
  peakDbFS: number
  currentDbFS: number
  passed: boolean
  isTesting5s: boolean
  testSecondsLeft: number
  testAudioUrl: string | null
  requestMic: (deviceIdOverride?: string) => Promise<boolean>
  start5sTest: () => Promise<void>
  stopStream: () => void
  streamRef?: React.RefObject<MediaStream | null>
}

export function classifyMicError(err: unknown): {
  type: Exclude<MicCheckErrorType, null>
  message: string
} {
  const name =
    typeof err === "object" && err !== null && "name" in err
      ? String((err as { name: unknown }).name)
      : ""

  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return {
      type: "NotAllowedError",
      message: "Trình duyệt đang chặn quyền truy cập micro.",
    }
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return {
      type: "NotFoundError",
      message: "Không tìm thấy micro trên thiết bị.",
    }
  }
  return {
    type: "OtherError",
    message: "Không thể kết nối micro. Vui lòng kiểm tra lại thiết bị và thử lại.",
  }
}

export function useMicCheck(): UseMicCheckReturn {
  const [status, setStatus] = React.useState<MicCheckStatus>("idle")
  const [errorType, setErrorType] = React.useState<MicCheckErrorType>(null)
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null)
  const [devices, setDevices] = React.useState<MediaDeviceInfo[]>([])
  const [selectedDeviceId, setSelectedDeviceIdState] = React.useState<string>("")
  const [analyser, setAnalyser] = React.useState<AnalyserNode | null>(null)
  const [peakDbFS, setPeakDbFS] = React.useState<number>(-100)
  const [currentDbFS, setCurrentDbFS] = React.useState<number>(-100)
  const [passed, setPassed] = React.useState(false)
  const [isTesting5s, setIsTesting5s] = React.useState(false)
  const [testSecondsLeft, setTestSecondsLeft] = React.useState(0)
  const [testAudioUrl, setTestAudioUrl] = React.useState<string | null>(null)

  const streamRef = React.useRef<MediaStream | null>(null)
  const audioCtxRef = React.useRef<AudioContext | null>(null)
  const vadRef = React.useRef(
    new VadTracker({
      micCheckThresholdDb: MIC_CHECK_MIN_DBFS,
      micCheckRequiredMs: MIC_CHECK_REQUIRED_MS,
    })
  )
  const rafRef = React.useRef<number | null>(null)
  const startTimeRef = React.useRef<number>(0)
  const testRecorderRef = React.useRef<MediaRecorder | null>(null)
  const testTimerRef = React.useRef<ReturnType<typeof setInterval> | null>(null)
  const testUrlRef = React.useRef<string | null>(null)
  const mountedRef = React.useRef(false)
  const requestIdRef = React.useRef(0)

  const cleanupTestTimer = React.useCallback(() => {
    if (testTimerRef.current) {
      clearInterval(testTimerRef.current)
      testTimerRef.current = null
    }
  }, [])

  const stopStream = React.useCallback(() => {
    requestIdRef.current++
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    cleanupTestTimer()
    const testRecorder = testRecorderRef.current
    testRecorderRef.current = null
    if (testRecorder && testRecorder.state !== "inactive") {
      testRecorder.onstop = null
      try {
        testRecorder.stop()
      } catch {
        // Ignore
      }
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
      setIsTesting5s(false)
      setTestSecondsLeft(0)
    }
  }, [cleanupTestTimer])

  React.useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      stopStream()
      if (testUrlRef.current) {
        URL.revokeObjectURL(testUrlRef.current)
      }
    }
  }, [stopStream])

  const refreshDevices = React.useCallback(async (isCurrent: () => boolean) => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.enumerateDevices) {
      return
    }
    try {
      const list = await navigator.mediaDevices.enumerateDevices()
      if (!isCurrent()) return
      const inputs = list.filter((d) => d.kind === "audioinput")
      setDevices(inputs)
      if (inputs.length > 0) {
        setSelectedDeviceIdState((prev) =>
          prev && inputs.some((d) => d.deviceId === prev)
            ? prev
            : inputs[0].deviceId
        )
      }
    } catch {
      // Ignore enumeration failure
    }
  }, [])

  const requestMic = React.useCallback(
    async (deviceIdOverride?: string): Promise<boolean> => {
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setStatus("error")
        setErrorType("NotFoundError")
        setErrorMessage("Trình duyệt không hỗ trợ truy cập micro.")
        return false
      }

      stopStream()
      const requestId = requestIdRef.current
      const isCurrent = () => mountedRef.current && requestIdRef.current === requestId
      setStatus("requesting")
      setErrorType(null)
      setErrorMessage(null)
      vadRef.current.reset()
      setPeakDbFS(-100)
      setCurrentDbFS(-100)
      setPassed(false)

      const targetDevice = deviceIdOverride ?? selectedDeviceId
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            ...(targetDevice ? { deviceId: { exact: targetDevice } } : {}),
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        })

        if (!isCurrent()) {
          stream.getTracks().forEach((track) => track.stop())
          return false
        }
        streamRef.current = stream
        await refreshDevices(isCurrent)
        if (!isCurrent()) return false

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
          node.fftSize = 2048
          source.connect(node)
          setAnalyser(node)

          const buffer = new Float32Array(node.fftSize)
          startTimeRef.current = performance.now()
          const sampleLoop = () => {
            if (!audioCtxRef.current || !streamRef.current) return
            node.getFloatTimeDomainData(buffer)
            const db = calculateRmsDbFS(buffer)
            const elapsed = performance.now() - startTimeRef.current
            vadRef.current.pushSample(db, elapsed)
            setCurrentDbFS(db)
            setPeakDbFS(vadRef.current.getPeakDbFS())
            if (vadRef.current.hasPassedMicCheck()) {
              setPassed(true)
            }
            rafRef.current = requestAnimationFrame(sampleLoop)
          }
          rafRef.current = requestAnimationFrame(sampleLoop)
        } else {
          // Non-WebAudio test environments
          setPassed(true)
        }

        setStatus("ready")
        return true
      } catch (err) {
        if (!isCurrent()) return false
        stopStream()
        const classified = classifyMicError(err)
        setStatus("error")
        setErrorType(classified.type)
        setErrorMessage(classified.message)
        return false
      }
    },
    [refreshDevices, selectedDeviceId, stopStream]
  )

  const setSelectedDeviceId = React.useCallback(
    (deviceId: string) => {
      setSelectedDeviceIdState(deviceId)
      if (status === "ready" || status === "requesting") {
        void requestMic(deviceId)
      }
    },
    [requestMic, status]
  )

  const start5sTest = React.useCallback(async () => {
    if (!streamRef.current) {
      const ok = await requestMic()
      if (!ok || !streamRef.current) return
    }
    if (typeof MediaRecorder === "undefined") return

    cleanupTestTimer()
    if (testUrlRef.current) {
      URL.revokeObjectURL(testUrlRef.current)
      testUrlRef.current = null
      setTestAudioUrl(null)
    }

    const mime = pickSupportedAudioMime()
    const chunks: Blob[] = []
    const rec = mime
      ? new MediaRecorder(streamRef.current, { mimeType: mime })
      : new MediaRecorder(streamRef.current)

    testRecorderRef.current = rec
    rec.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunks.push(ev.data)
      }
    }
    rec.onstop = () => {
      if (!mountedRef.current || testRecorderRef.current !== rec) return
      testRecorderRef.current = null
      const blob = new Blob(chunks, { type: rec.mimeType || mime || "audio/webm" })
      const url = URL.createObjectURL(blob)
      testUrlRef.current = url
      setTestAudioUrl(url)
      setIsTesting5s(false)
      setTestSecondsLeft(0)
      cleanupTestTimer()
    }

    setIsTesting5s(true)
    setTestSecondsLeft(5)
    rec.start(250)

    testTimerRef.current = setInterval(() => {
      setTestSecondsLeft((prev) => {
        if (prev <= 1) {
          cleanupTestTimer()
          if (rec.state !== "inactive") {
            rec.stop()
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }, [cleanupTestTimer, requestMic])

  return {
    status,
    errorType,
    errorMessage,
    devices,
    selectedDeviceId,
    setSelectedDeviceId,
    analyser,
    peakDbFS,
    currentDbFS,
    passed,
    isTesting5s,
    testSecondsLeft,
    testAudioUrl,
    requestMic,
    start5sTest,
    stopStream,
    streamRef,
  }
}
