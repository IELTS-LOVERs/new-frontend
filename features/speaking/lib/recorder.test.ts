import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  RECORDING_TIMESLICE_MS,
  createSpeakingRecorder,
  normalizeBaseAudioMime,
  pickSupportedAudioMime,
} from "./recorder"

const chunkStore = new Map<string, Blob>()

vi.mock("@/features/exam-engine/lib/idb", () => ({
  saveSpeakingChunk: vi.fn(async (key: string, blob: Blob) => {
    chunkStore.set(key, blob)
  }),
  loadSpeakingChunks: vi.fn(async (prefix: string) => {
    const entries = [...chunkStore.entries()]
      .filter(([k]) => k.startsWith(prefix))
      .sort(([a], [b]) => a.localeCompare(b))
    return entries.map(([, v]) => v)
  }),
  deleteSpeakingChunks: vi.fn(async (prefix: string) => {
    for (const key of [...chunkStore.keys()]) {
      if (key.startsWith(prefix)) chunkStore.delete(key)
    }
  }),
}))

describe("recorder.ts", () => {
  beforeEach(() => {
    chunkStore.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it("picks mime type strictly by priority order", () => {
    const isTypeSupported = vi.fn((mime: string) =>
      ["audio/ogg;codecs=opus", "audio/mp4"].includes(mime)
    )
    expect(pickSupportedAudioMime(isTypeSupported)).toBe("audio/ogg;codecs=opus")

    const safariSupported = vi.fn((mime: string) => mime === "audio/mp4")
    expect(pickSupportedAudioMime(safariSupported)).toBe("audio/mp4")

    const allSupported = vi.fn(() => true)
    expect(pickSupportedAudioMime(allSupported)).toBe("audio/webm;codecs=opus")

    const aacOnly = vi.fn((mime: string) => mime === "audio/mp4;codecs=mp4a.40.2")
    expect(pickSupportedAudioMime(aacOnly)).toBe("audio/mp4;codecs=mp4a.40.2")

    const noneSupported = vi.fn(() => false)
    expect(pickSupportedAudioMime(noneSupported)).toBe("")
  })

  it("normalizes base audio mime types for backend presign", () => {
    expect(normalizeBaseAudioMime("audio/webm;codecs=opus")).toBe("audio/webm")
    expect(normalizeBaseAudioMime("audio/ogg;codecs=opus")).toBe("audio/ogg")
    expect(normalizeBaseAudioMime("audio/mp4;mp4a.40.2")).toBe("audio/mp4")
    expect(normalizeBaseAudioMime("audio/mp4")).toBe("audio/mp4")
    expect(normalizeBaseAudioMime("audio/x-m4a")).toBe("audio/mp4")
  })

  it("starts MediaRecorder with 1000ms timeslice, persists chunks to IDB, and returns combined blob on stop", async () => {
    let dataHandler: ((e: { data: Blob }) => void) | null = null
    let stopHandler: (() => void) | null = null
    const startSpy = vi.fn()
    const stopSpy = vi.fn(() => {
      dataHandler?.({ data: new Blob(["chunk-1"], { type: "audio/webm" }) })
      dataHandler?.({ data: new Blob(["chunk-2"], { type: "audio/webm" }) })
      stopHandler?.()
    })

    class FakeMediaRecorder {
      static isTypeSupported = vi.fn((m: string) => m === "audio/webm;codecs=opus")
      mimeType = "audio/webm;codecs=opus"
      state: RecordingState = "inactive"
      ondataavailable: ((e: { data: Blob }) => void) | null = null
      onstop: (() => void) | null = null
      onerror: ((e: Event) => void) | null = null

      start(timeslice?: number) {
        this.state = "recording"
        dataHandler = this.ondataavailable
        stopHandler = this.onstop
        startSpy(timeslice)
      }

      stop() {
        this.state = "inactive"
        stopSpy()
      }
    }

    vi.stubGlobal("MediaRecorder", FakeMediaRecorder)

    const fakeStream = {
      getTracks: () => [{ stop: vi.fn() }],
    } as unknown as MediaStream

    const recorder = createSpeakingRecorder({
      stream: fakeStream,
      attemptId: "att-1",
      questionId: "q-1",
      take: 1,
    })

    await recorder.start()
    expect(startSpy).toHaveBeenCalledWith(RECORDING_TIMESLICE_MS)
    expect(RECORDING_TIMESLICE_MS).toBe(1000)

    const result = await recorder.stop()
    expect(result.mimeType).toBe("audio/webm")
    expect(result.blob.size).toBeGreaterThan(0)
    expect(chunkStore.size).toBe(2)
    expect([...chunkStore.keys()]).toEqual([
      "speaking:att-1:q-1:1:chunk:00000",
      "speaking:att-1:q-1:1:chunk:00001",
    ])
  })
})
