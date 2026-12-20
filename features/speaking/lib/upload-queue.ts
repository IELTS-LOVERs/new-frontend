import {
  deleteSpeakingChunks,
  deleteSpeakingUploadItem,
  listSpeakingChunkPrefixes,
  loadSpeakingChunks,
  loadSpeakingUploadItems,
  saveSpeakingUploadItem,
} from "@/features/exam-engine/lib/idb"
import { ApiError } from "@/lib/api/client"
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
import { normalizeBaseAudioMime, RECORDING_TIMESLICE_MS } from "./recorder"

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
  recordingId?: string
  uploadUrl?: string
  uploadExpiresAt?: number
  putSucceeded?: boolean
  terminal?: boolean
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
  failedCount: number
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
  onConfirmed?: (recording: SpeakingRecording, attemptId: string) => void
  onChange?: (snapshot: UploadQueueSnapshot) => void
}

function makeUploadId(input: EnqueueSpeakingUploadInput): string {
  if (input.chunkPrefix) return input.chunkPrefix
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${input.attemptId}:${input.questionId}:${input.take}:${crypto.randomUUID()}`
  }
  return `${input.attemptId}:${input.questionId}:${input.take}:${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function getUploadQueueSnapshot(items: QueuedSpeakingUpload[], uploading: boolean): UploadQueueSnapshot {
  const pendingCount = items.filter((item) => !item.terminal).length
  return {
    pendingCount,
    uploading: uploading && pendingCount > 0,
    failedCount: items.filter((item) => item.attempts > 0).length,
    lastError: items.findLast((item) => item.lastError)?.lastError ?? null,
    items,
  }
}

function isPermanentUploadError(error: unknown): boolean {
  return error instanceof ApiError && error.status >= 400 && error.status < 500 &&
    ![401, 408, 425, 429].includes(error.status) && error.code !== "MEDIA_NOT_UPLOADED"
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
  let processingPromise: Promise<void> | null = null
  let retryAt: number | null = null
  const recoveries = new Map<string, Promise<void>>()
  const listeners = new Set<(snapshot: UploadQueueSnapshot) => void>()
  const confirmedListeners = new Set<(recording: SpeakingRecording, attemptId: string) => void>()

  if (options.onChange) {
    listeners.add(options.onChange)
  }
  if (options.onConfirmed) {
    confirmedListeners.add(options.onConfirmed)
  }

  const getSnapshot = async (attemptId?: string) =>
    getUploadQueueSnapshot(await loadSpeakingUploadItems<QueuedSpeakingUpload>(attemptId), uploading)

  const notify = async () => {
    const snapshot = await getSnapshot()
    for (const cb of listeners) {
      cb(snapshot)
    }
    return snapshot
  }

  const scheduleRetry = (nextRetryAt: number) => {
    if (disposed || (retryAt !== null && retryAt <= nextRetryAt)) return
    if (retryTimer) clearTimeout(retryTimer)
    retryAt = nextRetryAt
    retryTimer = setTimeout(() => {
      retryTimer = null
      retryAt = null
      void processAll()
    }, Math.max(20, nextRetryAt - Date.now()))
  }

  const processSingle = async (item: QueuedSpeakingUpload): Promise<void> => {
    let checkingExpiredUpload = false
    try {
      let { recordingId, uploadUrl } = item
      if (!recordingId || !uploadUrl) {
        const presign = await presignSpeakingRecordingApi(item.attemptId, {
          questionId: item.questionId,
          mimeType: item.mimeType,
          size: item.blob.size,
          durationMs: item.durationMs,
        })
        recordingId = presign.recordingId
        uploadUrl = presign.uploadUrl
        item = { ...item, recordingId, uploadUrl, uploadExpiresAt: Date.now() + presign.expiresIn * 1000 }
        await saveSpeakingUploadItem(item)
      }

      checkingExpiredUpload = !item.putSucceeded && Date.now() >= (item.uploadExpiresAt ?? Infinity)
      if (!item.putSucceeded && !checkingExpiredUpload) {
        const putRes = await fetch(uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": item.mimeType },
          body: item.blob,
        })
        if (!putRes.ok) {
          throw new Error(`Tải tệp ghi âm thất bại (HTTP ${putRes.status}).`)
        }
        item = { ...item, putSucceeded: true }
        await saveSpeakingUploadItem(item)
      }

      const confirmed = await confirmSpeakingRecordingApi(
        item.attemptId,
        recordingId,
        {
          durationMs: item.durationMs,
          speechActivity: item.speechActivity,
          select: item.select ?? true,
        }
      )

      if (item.chunkPrefix) {
        await deleteSpeakingChunks(item.chunkPrefix)
      }
      await deleteSpeakingUploadItem(item.id)
      for (const cb of confirmedListeners) {
        cb(confirmed.recording, item.attemptId)
      }
    } catch (err) {
      const message = formatApiError(err, "Không thể tải bản ghi lên máy chủ.")
      if (err instanceof ApiError && err.code === "MEDIA_NOT_UPLOADED") {
        item = checkingExpiredUpload
          ? { ...item, recordingId: undefined, uploadUrl: undefined, uploadExpiresAt: undefined, putSucceeded: false }
          : { ...item, putSucceeded: false }
      }
      await saveSpeakingUploadItem({
        ...item,
        attempts: item.attempts + 1,
        nextRetryAt: Date.now() + computeBackoffMs(item.attempts, baseBackoffMs, maxBackoffMs),
        lastError: message,
        terminal: isPermanentUploadError(err),
      })
    }
  }

  const processAll = async (forceNow = false, attemptId?: string): Promise<void> => {
    if (disposed || !isOnline()) return
    if (processingPromise) {
      await processingPromise
      return processAll(forceNow, attemptId)
    }

    processingPromise = (async () => {
      uploading = true
      try {
        const { items } = await notify()
        const now = Date.now()
        for (const item of items.sort((a, b) => a.createdAt - b.createdAt)) {
          if (disposed || !isOnline()) break
          if (!item.terminal && (!attemptId || item.attemptId === attemptId) &&
              (forceNow || item.nextRetryAt <= now)) {
            await processSingle(item)
          }
        }
      } finally {
        uploading = false
        try {
          const { items } = await notify()
          for (const item of items) {
            if (!item.terminal) scheduleRetry(item.nextRetryAt)
          }
        } finally {
          processingPromise = null
        }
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

  const persistUpload = async (input: EnqueueSpeakingUploadInput): Promise<QueuedSpeakingUpload> => {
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
    return item
  }

  const enqueue = async (input: EnqueueSpeakingUploadInput): Promise<QueuedSpeakingUpload> => {
    const item = await persistUpload(input)
    await notify()
    void processAll(false, input.attemptId)
    return item
  }

  const recoverChunks = (attemptId: string, answeredQuestionIds: ReadonlySet<string>): Promise<void> => {
    const existing = recoveries.get(attemptId)
    if (existing) return existing

    const recovery = (async () => {
      const prefixes = await listSpeakingChunkPrefixes(attemptId)
      const queued = await loadSpeakingUploadItems<QueuedSpeakingUpload>(attemptId)
      const queuedPrefixes = new Set(queued.map((item) => item.chunkPrefix))
      for (const prefix of prefixes) {
        if (queuedPrefixes.has(prefix)) continue
        const [, , questionId, rawTake] = prefix.split(":")
        if (answeredQuestionIds.has(questionId)) {
          await deleteSpeakingChunks(prefix)
          continue
        }
        const chunks = await loadSpeakingChunks(prefix)
        if (!chunks.length) continue
        const mimeType = normalizeBaseAudioMime(chunks[0].type)
        await persistUpload({
          attemptId,
          questionId,
          take: Number(rawTake),
          mimeType,
          durationMs: chunks.length * RECORDING_TIMESLICE_MS,
          speechActivity: [],
          blob: new Blob(chunks, { type: mimeType }),
          chunkPrefix: prefix,
        })
      }
      await notify()
    })().finally(() => recoveries.delete(attemptId))

    recoveries.set(attemptId, recovery)
    return recovery
  }

  const flush = async (
    attemptId: string,
    timeoutMs = 60_000
  ): Promise<FlushUploadResult> => {
    const deadline = Date.now() + timeoutMs
    void processAll(false, attemptId)
    let snapshot = await getSnapshot(attemptId)
    while (snapshot.pendingCount > 0 && Date.now() < deadline && !disposed) {
      const waitMs = Math.min(250, Math.max(10, deadline - Date.now()))
      await new Promise((r) => setTimeout(r, waitMs))
      snapshot = await getSnapshot(attemptId)
    }
    return {
      pendingCount: snapshot.pendingCount,
      timedOut: snapshot.pendingCount > 0,
      failedCount: snapshot.items.filter((item) => item.terminal).length,
    }
  }

  const subscribe = (cb: (snapshot: UploadQueueSnapshot) => void) => {
    listeners.add(cb)
    return () => {
      listeners.delete(cb)
    }
  }

  const subscribeConfirmed = (cb: (recording: SpeakingRecording, attemptId: string) => void) => {
    confirmedListeners.add(cb)
    return () => {
      confirmedListeners.delete(cb)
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
    recoverChunks,
    processNext: (attemptId?: string) => processAll(false, attemptId),
    retryAll: (attemptId?: string) => processAll(true, attemptId),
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
