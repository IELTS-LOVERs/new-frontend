import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  confirmSpeakingRecordingApi,
  presignSpeakingRecordingApi,
} from "@/lib/api/speaking-recordings"
import {
  computeBackoffMs,
  createUploadQueueManager,
  type QueuedSpeakingUpload,
} from "./upload-queue"

vi.mock("@/lib/api/speaking-recordings", () => ({
  presignSpeakingRecordingApi: vi.fn(),
  confirmSpeakingRecordingApi: vi.fn(),
}))

const queueStore = new Map<string, QueuedSpeakingUpload>()
const deletedChunkPrefixes: string[] = []

vi.mock("@/features/exam-engine/lib/idb", () => ({
  saveSpeakingUploadItem: vi.fn(async (item: QueuedSpeakingUpload) => {
    queueStore.set(item.id, item)
  }),
  loadSpeakingUploadItems: vi.fn(async (attemptId?: string) => {
    const items = [...queueStore.values()]
    return attemptId ? items.filter((i) => i.attemptId === attemptId) : items
  }),
  deleteSpeakingUploadItem: vi.fn(async (id: string) => {
    queueStore.delete(id)
  }),
  deleteSpeakingChunks: vi.fn(async (prefix: string) => {
    deletedChunkPrefixes.push(prefix)
  }),
}))

describe("upload-queue.ts", () => {
  beforeEach(() => {
    queueStore.clear()
    deletedChunkPrefixes.length = 0
    vi.clearAllMocks()
    vi.stubGlobal("fetch", vi.fn())
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it("computes capped exponential backoff from 1s to 30s", () => {
    expect(computeBackoffMs(0)).toBe(1000)
    expect(computeBackoffMs(1)).toBe(2000)
    expect(computeBackoffMs(2)).toBe(4000)
    expect(computeBackoffMs(4)).toBe(16000)
    expect(computeBackoffMs(5)).toBe(30000)
    expect(computeBackoffMs(10)).toBe(30000)
  })

  it("uploads presign -> PUT -> confirm and removes IDB item and chunks", async () => {
    vi.mocked(presignSpeakingRecordingApi).mockResolvedValue({
      recordingId: "rec-1",
      mediaId: "media-1",
      uploadUrl: "https://storage.local/put-1",
      expiresIn: 900,
    })
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 200 }))
    vi.mocked(confirmSpeakingRecordingApi).mockResolvedValue({
      recording: {
        id: "rec-1",
        questionId: "q-1",
        part: 1,
        take: 1,
        durationMs: 3200,
        speechActivity: [{ start: 0.2, end: 2.9 }],
        isSelected: true,
        status: "uploaded",
        mediaId: "media-1",
      },
      answerSaved: true,
    })

    const onConfirmed = vi.fn()
    const manager = createUploadQueueManager({
      isOnline: () => true,
      onConfirmed,
    })

    const subConfirmed = vi.fn()
    const unsubConfirmed = manager.subscribeConfirmed(subConfirmed)

    await manager.enqueue({
      attemptId: "att-1",
      questionId: "q-1",
      take: 1,
      mimeType: "audio/webm",
      durationMs: 3200,
      speechActivity: [{ start: 0.2, end: 2.9 }],
      blob: new Blob(["audio-data"], { type: "audio/webm" }),
      chunkPrefix: "speaking:att-1:q-1:1:chunk:",
    })

    await manager.flush("att-1", 5000)
    unsubConfirmed()

    expect(presignSpeakingRecordingApi).toHaveBeenCalledWith("att-1", {
      questionId: "q-1",
      mimeType: "audio/webm",
      size: 10,
      durationMs: 3200,
    })
    expect(fetch).toHaveBeenCalledWith("https://storage.local/put-1", {
      method: "PUT",
      headers: { "Content-Type": "audio/webm" },
      body: expect.any(Blob),
    })
    expect(confirmSpeakingRecordingApi).toHaveBeenCalledWith("att-1", "rec-1", {
      durationMs: 3200,
      speechActivity: [{ start: 0.2, end: 2.9 }],
      select: true,
    })
    expect(queueStore.size).toBe(0)
    expect(deletedChunkPrefixes).toContain("speaking:att-1:q-1:1:chunk:")
    expect(onConfirmed).toHaveBeenCalledTimes(1)
    expect(subConfirmed).toHaveBeenCalledTimes(1)
  })

  it("pauses while offline and resumes automatically when online event fires", async () => {
    let online = false
    const listeners = new Map<string, () => void>()

    vi.mocked(presignSpeakingRecordingApi).mockResolvedValue({
      recordingId: "rec-2",
      mediaId: "media-2",
      uploadUrl: "https://storage.local/put-2",
      expiresIn: 900,
    })
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 200 }))
    vi.mocked(confirmSpeakingRecordingApi).mockResolvedValue({
      recording: {
        id: "rec-2",
        questionId: "q-2",
        part: 2,
        take: 1,
        durationMs: 4000,
        speechActivity: [],
        isSelected: true,
        status: "uploaded",
        mediaId: "media-2",
      },
      answerSaved: true,
    })

    const manager = createUploadQueueManager({
      isOnline: () => online,
      addOnlineListener: (cb) => {
        listeners.set("online", cb)
        return () => listeners.delete("online")
      },
    })

    await manager.enqueue({
      attemptId: "att-1",
      questionId: "q-2",
      take: 1,
      mimeType: "audio/webm",
      durationMs: 4000,
      speechActivity: [],
      blob: new Blob(["abc"], { type: "audio/webm" }),
    })

    // While offline, presign must not run yet
    await manager.processNext()
    expect(presignSpeakingRecordingApi).not.toHaveBeenCalled()
    expect(queueStore.size).toBe(1)

    // Go online and fire listener
    online = true
    listeners.get("online")?.()
    await manager.flush("att-1", 5000)

    expect(presignSpeakingRecordingApi).toHaveBeenCalledTimes(1)
    expect(queueStore.size).toBe(0)
    manager.dispose()
  })

  it("retries failed upload with backoff and reports remaining pending on flush timeout", async () => {
    vi.mocked(presignSpeakingRecordingApi).mockRejectedValue(new Error("network down"))

    const manager = createUploadQueueManager({
      isOnline: () => true,
      baseBackoffMs: 20,
      maxBackoffMs: 40,
    })

    await manager.enqueue({
      attemptId: "att-1",
      questionId: "q-3",
      take: 1,
      mimeType: "audio/webm",
      durationMs: 2000,
      speechActivity: [],
      blob: new Blob(["xyz"], { type: "audio/webm" }),
    })

    const flushResult = await manager.flush("att-1", 70)
    expect(flushResult.pendingCount).toBe(1)
    expect(flushResult.timedOut).toBe(true)
    expect(queueStore.size).toBe(1)
    manager.dispose()
  })
})
