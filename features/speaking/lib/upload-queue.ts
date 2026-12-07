import {
  deleteSpeakingChunks,
  deleteSpeakingUploadItem,
  loadSpeakingUploadItems,
  saveSpeakingUploadItem,
} from "@/features/exam-engine/lib/idb"
import { formatApiError } from "@/lib/api/error-messages"
import {
  confirmSpeakingRecordingApi,
  presignSpeakingRecordingApi,
} from "@/lib/api/speaking-recordings"
import type {
  SpeakingRecording,
  SpeakingRecordingMimeType,
  SpeechActivitySegment,
} from "@/lib/api/types"

export interface QueuedSpeakingUpload {
  id: string
  attemptId: string
  questionId: string
  take: number
  mimeType: SpeakingRecordingMimeType
  durationMs: number
  speechActivity: SpeechActivitySegment[]
  blob: Blob
  chunkPrefix?: string
  select?: boolean
  attempts: number
  nextRetryAt: number
  lastError?: string
  createdAt: number
}

export interface EnqueueSpeakingUploadInput {
  attemptId: string
  questionId: string
  take: number
  mimeType: SpeakingRecordingMimeType
  durationMs: number
  speechActivity: SpeechActivitySegment[]
  blob: Blob
  chunkPrefix?: string
  select?: boolean
}

export interface UploadQueueSnapshot {
  pendingCount: number
  uploading: boolean
  failedCount: number
  lastError: string | null
  items: QueuedSpeakingUpload[]
}

export interface FlushUploadResult {
  pendingCount: number
  timedOut: boolean
}

export function computeBackoffMs(
  retryIndex: number,
  baseMs = 1000,
  maxMs = 30_000
): number {
  const safeRetry = Math.max(0, retryIndex)
  return Math.min(maxMs, baseMs * Math.pow(2, safeRetry))
}

export interface UploadQueueManagerOptions {
  isOnline?: () => boolean
  addOnlineListener?: (cb: () => void) => () => void
  baseBackoffMs?: number
  maxBackoffMs?: number
  onConfirmed?: (recording: SpeakingRecording) => void
  onChange?: (snapshot: UploadQueueSnapshot) => void
}

function makeUploadId(input: EnqueueSpeakingUploadInput): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${input.attemptId}:${input.questionId}:${input.take}:${crypto.randomUUID()}`
  }
  return `${input.attemptId}:${input.questionId}:${input.take}:${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function createUploadQueueManager(options: UploadQueueManagerOptions = {}) {
  const isOnline =
    options.isOnline ??
    (() => (typeof navigator === "undefined" ? true : navigator.onLine))
  const baseBackoffMs = options.baseBackoffMs ?? 1000
  const maxBackoffMs = options.maxBackoffMs ?? 30_000

  let uploading = false
  let disposed = false
  let retryTimer: ReturnType<typeof setTimeout> | null = null
  let lastError: string | null = null
  let processingPromise: Promise<void> | null = null
  const listeners = new Set<(snapshot: UploadQueueSnapshot) => void>()
  const confirmedListeners = new Set<(recording: SpeakingRecording) => void>()

  if (options.onChange) {
    listeners.add(options.onChange)
  }
  if (options.onConfirmed) {
    confirmedListeners.add(options.onConfirmed)
  }

  const notify = async (attemptId?: string) => {
    const items = await loadSpeakingUploadItems<QueuedSpeakingUpload>(attemptId)
    const snapshot: UploadQueueSnapshot = {
      pendingCount: items.length,
      uploading,
      failedCount: items.filter((i) => i.attempts > 0).length,
      lastError,
      items,
    }
    for (const cb of listeners) {
      cb(snapshot)
    }
    return snapshot
  }

  const scheduleRetry = (delayMs: number) => {
    if (disposed) return
    if (retryTimer) clearTimeout(retryTimer)
    retryTimer = setTimeout(() => {
      retryTimer = null
      void processAll()
    }, delayMs)
  }

  const processSingle = async (item: QueuedSpeakingUpload): Promise<boolean> => {
    try {
      const presign = await presignSpeakingRecordingApi(item.attemptId, {
        questionId: item.questionId,
        mimeType: item.mimeType,
        size: item.blob.size,
        durationMs: item.durationMs,
      })

      const putRes = await fetch(presign.uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": item.mimeType,
        },
        body: item.blob,
      })

      if (!putRes.ok) {
        throw new Error(`Tải tệp ghi âm thất bại (HTTP ${putRes.status}).`)
      }

      const confirmed = await confirmSpeakingRecordingApi(
        item.attemptId,
        presign.recordingId,
        {
          durationMs: item.durationMs,
          speechActivity: item.speechActivity,
          select: item.select ?? true,
        }
      )

      await deleteSpeakingUploadItem(item.id)
      if (item.chunkPrefix) {
        await deleteSpeakingChunks(item.chunkPrefix)
      }
      lastError = null
      for (const cb of confirmedListeners) {
        cb(confirmed.recording)
      }
      return true
    } catch (err) {
      const message = formatApiError(err, "Không thể tải bản ghi lên máy chủ.")
      const nextAttempts = item.attempts + 1
      const backoff = computeBackoffMs(item.attempts, baseBackoffMs, maxBackoffMs)
      const updated: QueuedSpeakingUpload = {
        ...item,
        attempts: nextAttempts,
        nextRetryAt: Date.now() + backoff,
        lastError: message,
      }
      lastError = message
      await saveSpeakingUploadItem(updated)
      return false
    }
  }

  const processAll = async (forceNow = false): Promise<void> => {
    if (disposed || !isOnline()) return
    if (processingPromise) return processingPromise

    processingPromise = (async () => {
      uploading = true
      await notify()
      try {
        while (!disposed && isOnline()) {
          const items = await loadSpeakingUploadItems<QueuedSpeakingUpload>()
          if (items.length === 0) break

          const now = Date.now()
          const readyItem = forceNow
            ? items[0]
            : items.find((i) => i.nextRetryAt <= now)

          if (!readyItem) {
            const soonest = Math.min(...items.map((i) => i.nextRetryAt))
            scheduleRetry(Math.max(20, soonest - now))
            break
          }

          const ok = await processSingle(readyItem)
          await notify()
          if (!ok) {
            if (!forceNow) {
              const delay = computeBackoffMs(
                readyItem.attempts,
                baseBackoffMs,
                maxBackoffMs
              )
              scheduleRetry(delay)
            }
            break
          }
        }
      } finally {
        uploading = false
        await notify()
        processingPromise = null
      }
    })()

    return processingPromise
  }

  const removeOnlineListener =
    options.addOnlineListener?.(() => {
      void processAll(true)
    }) ??
    (typeof window !== "undefined"
      ? (() => {
          const handler = () => {
            void processAll(true)
          }
          window.addEventListener("online", handler)
          return () => window.removeEventListener("online", handler)
        })()
      : () => {})

  const enqueue = async (input: EnqueueSpeakingUploadInput): Promise<QueuedSpeakingUpload> => {
    const item: QueuedSpeakingUpload = {
      id: makeUploadId(input),
      attemptId: input.attemptId,
      questionId: input.questionId,
      take: input.take,
      mimeType: input.mimeType,
      durationMs: input.durationMs,
      speechActivity: input.speechActivity,
      blob: input.blob,
      chunkPrefix: input.chunkPrefix,
      select: input.select ?? true,
      attempts: 0,
      nextRetryAt: 0,
      createdAt: Date.now(),
    }
    await saveSpeakingUploadItem(item)
    await notify(input.attemptId)
    if (isOnline()) {
      void processAll(true)
    }
    return item
  }

  const flush = async (
    attemptId: string,
    timeoutMs = 60_000
  ): Promise<FlushUploadResult> => {
    const deadline = Date.now() + timeoutMs
    while (Date.now() < deadline && !disposed) {
      if (isOnline()) {
        await processAll(true)
      }
      const remaining = await loadSpeakingUploadItems<QueuedSpeakingUpload>(attemptId)
      if (remaining.length === 0) {
        return { pendingCount: 0, timedOut: false }
      }
      const waitMs = Math.min(250, Math.max(10, deadline - Date.now()))
      await new Promise((r) => setTimeout(r, waitMs))
    }
    const remaining = await loadSpeakingUploadItems<QueuedSpeakingUpload>(attemptId)
    return {
      pendingCount: remaining.length,
      timedOut: remaining.length > 0,
    }
  }

  const subscribe = (cb: (snapshot: UploadQueueSnapshot) => void) => {
    listeners.add(cb)
    return () => {
      listeners.delete(cb)
    }
  }

  const subscribeConfirmed = (cb: (recording: SpeakingRecording) => void) => {
    confirmedListeners.add(cb)
    return () => {
      confirmedListeners.delete(cb)
    }
  }

  const getSnapshot = async (attemptId?: string): Promise<UploadQueueSnapshot> => {
    const items = await loadSpeakingUploadItems<QueuedSpeakingUpload>(attemptId)
    return {
      pendingCount: items.length,
      uploading,
      failedCount: items.filter((i) => i.attempts > 0).length,
      lastError,
      items,
    }
  }

  const dispose = () => {
    disposed = true
    if (retryTimer) {
      clearTimeout(retryTimer)
      retryTimer = null
    }
    removeOnlineListener()
    listeners.clear()
    confirmedListeners.clear()
  }

  return {
    enqueue,
    processNext: () => processAll(false),
    retryAll: () => processAll(true),
    flush,
    subscribe,
    subscribeConfirmed,
    getSnapshot,
    dispose,
  }
}

let sharedManager: ReturnType<typeof createUploadQueueManager> | null = null

export function getSharedUploadQueueManager() {
  if (!sharedManager) {
    sharedManager = createUploadQueueManager()
  }
  return sharedManager
}
