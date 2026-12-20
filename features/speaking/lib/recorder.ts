import {
  deleteSpeakingChunks,
  saveSpeakingChunk,
} from "@/features/exam-engine/lib/idb"
import type { SpeakingRecordingMimeType } from "@/lib/api/types"

export const RECORDING_TIMESLICE_MS = 1000

export const AUDIO_MIME_PRIORITY = [
  "audio/webm;codecs=opus",
  "audio/ogg;codecs=opus",
  "audio/mp4;codecs=mp4a.40.2",
  "audio/mp4",
] as const

export function pickSupportedAudioMime(
  isTypeSupported?: (mime: string) => boolean
): string {
  const checker =
    isTypeSupported ??
    (typeof MediaRecorder !== "undefined" &&
    typeof MediaRecorder.isTypeSupported === "function"
      ? (m: string) => MediaRecorder.isTypeSupported(m)
      : null)

  if (!checker) return ""

  for (const candidate of AUDIO_MIME_PRIORITY) {
    try {
      if (checker(candidate)) {
        return candidate
      }
    } catch {
      // Ignore browser quirks
    }
  }
  return ""
}

export function normalizeBaseAudioMime(rawMime: string): SpeakingRecordingMimeType {
  const lower = rawMime.trim().toLowerCase()
  if (lower.startsWith("audio/ogg")) return "audio/ogg"
  if (lower.startsWith("audio/mp4") || lower.startsWith("audio/x-m4a")) {
    return "audio/mp4"
  }
  return "audio/webm"
}

export function buildSpeakingChunkPrefix(
  attemptId: string,
  questionId: string,
  take: number
): string {
  return `speaking:${attemptId}:${questionId}:${take}:chunk:`
}

export interface RecordedAudioResult {
  blob: Blob
  mimeType: SpeakingRecordingMimeType
  durationMs: number
  chunkPrefix: string
}

export interface SpeakingRecorderHandle {
  start: () => Promise<void>
  stop: () => Promise<RecordedAudioResult>
  discard: () => Promise<void>
  isRecording: () => boolean
  getSelectedMimeType: () => string
}

export interface CreateSpeakingRecorderOptions {
  stream: MediaStream
  attemptId: string
  questionId: string
  take: number
  persistChunks?: boolean
  onChunkSaved?: (chunkIndex: number, sizeBytes: number) => void
  onError?: (error: Error) => void
}

export function createSpeakingRecorder({
  stream,
  attemptId,
  questionId,
  take,
  persistChunks = true,
  onChunkSaved,
  onError,
}: CreateSpeakingRecorderOptions): SpeakingRecorderHandle {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("Trình duyệt hiện tại không hỗ trợ ghi âm (MediaRecorder).")
  }

  const chosenMime = pickSupportedAudioMime()
  const chunkPrefix = buildSpeakingChunkPrefix(attemptId, questionId, take)
  const chunks: Blob[] = []
  const chunkWritePromises: Promise<void>[] = []

  let recorder: MediaRecorder | null = null
  let startedAt = 0
  let chunkSeq = 0
  let active = false
  let stoppedPromise: Promise<void> | null = null
  let resolveStopped: (() => void) | null = null

  const start = async () => {
    if (active) return
    chunks.length = 0
    chunkWritePromises.length = 0
    chunkSeq = 0

    recorder = chosenMime
      ? new MediaRecorder(stream, { mimeType: chosenMime })
      : new MediaRecorder(stream)

    stoppedPromise = new Promise<void>((resolve) => {
      resolveStopped = resolve
    })

    recorder.ondataavailable = (event) => {
      if (!event.data || event.data.size === 0) return
      const index = chunkSeq
      chunkSeq += 1
      chunks.push(event.data)
      if (persistChunks) {
        const chunkKey = `${chunkPrefix}${String(index).padStart(5, "0")}`
        const writePromise = saveSpeakingChunk(chunkKey, event.data)
        chunkWritePromises.push(writePromise)
      }
      onChunkSaved?.(index, event.data.size)
    }

    recorder.onstop = () => {
      resolveStopped?.()
      resolveStopped = null
    }

    recorder.onerror = () => {
      onError?.(new Error("Đã xảy ra lỗi khi ghi âm."))
    }

    startedAt = Date.now()
    active = true
    recorder.start(RECORDING_TIMESLICE_MS)
  }

  const stop = async (): Promise<RecordedAudioResult> => {
    if (!recorder) {
      throw new Error("Bộ ghi âm chưa được khởi tạo.")
    }

    const activeRecorder = recorder
    if (activeRecorder.state !== "inactive") {
      activeRecorder.stop()
    } else {
      resolveStopped?.()
      resolveStopped = null
    }
    await (stoppedPromise ?? Promise.resolve())
    await Promise.allSettled(chunkWritePromises)
    active = false

    const rawMime = activeRecorder.mimeType || chosenMime || "audio/webm"
    const normalizedMime = normalizeBaseAudioMime(rawMime)
    const blob = new Blob(chunks, { type: normalizedMime })
    const durationMs = Math.max(0, Date.now() - startedAt)

    return {
      blob,
      mimeType: normalizedMime,
      durationMs,
      chunkPrefix,
    }
  }

  const discard = async () => {
    if (recorder) recorder.ondataavailable = null
    if (recorder && recorder.state !== "inactive") {
      try {
        recorder.stop()
      } catch {
        // Ignore
      }
    }
    active = false
    chunks.length = 0
    if (persistChunks) {
      await Promise.allSettled(chunkWritePromises)
      await deleteSpeakingChunks(chunkPrefix)
    }
  }

  return {
    start,
    stop,
    discard,
    isRecording: () => active,
    getSelectedMimeType: () => chosenMime || "audio/webm",
  }
}
