import "@testing-library/jest-dom/vitest"
import { act, renderHook, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { VocabularyItemDto } from "@/lib/api/types"
import { VOCAB_OFFLINE_QUEUE_KEY, useReviewSession } from "./use-review-session"

const getVocabularyReviewQueueApiMock = vi.fn()
const reviewVocabularyApiMock = vi.fn()

const idbStore = new Map<string, unknown>()
const idbGetMock = vi.fn(async (key: string) => idbStore.get(key))
const idbSetMock = vi.fn(async (key: string, val: unknown) => {
  idbStore.set(key, val)
})

vi.mock("idb-keyval", () => ({
  get: (key: string) => idbGetMock(key),
  set: (key: string, val: unknown) => idbSetMock(key, val),
}))

vi.mock("@/lib/api/vocabulary", () => ({
  getVocabularyReviewQueueApi: (...args: unknown[]) =>
    getVocabularyReviewQueueApiMock(...args),
  reviewVocabularyApi: (...args: unknown[]) =>
    reviewVocabularyApiMock(...args),
}))

function makeItem(id: string, word: string): VocabularyItemDto {
  return {
    id,
    userId: "u1",
    key: word.toLowerCase(),
    word,
    meaningVi: `nghĩa của ${word}`,
    examples: [],
    synonyms: [],
    antonyms: [],
    imageUrl: null,
    audioUrl: null,
    tags: [],
    sources: [],
    srs: {
      repetitions: 0,
      interval: 0,
      easeFactor: 2.5,
      nextReviewAt: "2026-12-07T00:00:00.000Z",
      lastReviewedAt: null,
      lapses: 0,
    },
    status: "new",
    archivedAt: null,
    createdAt: "2026-12-07T00:00:00.000Z",
    updatedAt: "2026-12-07T00:00:00.000Z",
  }
}

describe("useReviewSession", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    idbStore.clear()
    Object.defineProperty(window.navigator, "onLine", {
      configurable: true,
      value: true,
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("re-queues 'Quên' (q=1) card to end of session and avoids double-posting within 10 minutes", async () => {
    const c1 = makeItem("id-1", "mitigate")
    const c2 = makeItem("id-2", "resilient")

    getVocabularyReviewQueueApiMock.mockResolvedValue({
      items: [c1, c2],
      dueRemaining: 0,
      newRemaining: 0,
    })
    reviewVocabularyApiMock.mockImplementation(async (id: string) => ({
      item: id === "id-1" ? c1 : c2,
      nextIntervals: {
        1: { interval: 1, minutes: 10, nextReviewAt: "2026-12-07T00:10:00.000Z" },
        3: { interval: 1, minutes: 1440, nextReviewAt: "2026-12-08T00:00:00.000Z" },
        4: { interval: 1, minutes: 1440, nextReviewAt: "2026-12-08T00:00:00.000Z" },
        5: { interval: 1, minutes: 1440, nextReviewAt: "2026-12-08T00:00:00.000Z" },
      },
    }))

    const { result } = renderHook(() => useReviewSession())

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(result.current.currentItem?.id).toBe("id-1")

    // Rate c1 as Quên (1) -> moves c1 to end, advances to c2, posts once
    await act(async () => {
      await result.current.rate(1)
    })

    expect(reviewVocabularyApiMock).toHaveBeenCalledTimes(1)
    expect(reviewVocabularyApiMock.mock.calls[0][0]).toBe("id-1")
    expect(result.current.currentItem?.id).toBe("id-2")

    // Rate c2 as Nhớ (4) -> advances back to re-queued c1
    await act(async () => {
      await result.current.rate(4)
    })

    expect(reviewVocabularyApiMock).toHaveBeenCalledTimes(2)
    expect(result.current.currentItem?.id).toBe("id-1")

    // Rate re-queued c1 as Quên (1) again within 10 minutes -> re-queues without posting a second API call
    await act(async () => {
      await result.current.rate(1)
    })

    expect(reviewVocabularyApiMock).toHaveBeenCalledTimes(2)
    expect(result.current.currentItem?.id).toBe("id-1")

    // Rate re-queued c1 as Nhớ (4) -> completes session
    await act(async () => {
      await result.current.rate(4)
    })

    expect(result.current.isFinished).toBe(true)
    expect(result.current.summary.forgotCount).toBe(2)
    expect(result.current.summary.rememberedCount).toBe(2)
  })

  it("queues reviews in IndexedDB (vocab-review-queue) when offline and flushes in order when back online", async () => {
    const c1 = makeItem("id-1", "ubiquitous")
    const c2 = makeItem("id-2", "paradigm")

    getVocabularyReviewQueueApiMock.mockResolvedValue({
      items: [c1, c2],
      dueRemaining: 0,
      newRemaining: 0,
    })
    reviewVocabularyApiMock.mockResolvedValue({
      item: c1,
      nextIntervals: {
        1: { interval: 1, minutes: 10, nextReviewAt: "2026-12-07T00:10:00.000Z" },
        3: { interval: 1, minutes: 1440, nextReviewAt: "2026-12-08T00:00:00.000Z" },
        4: { interval: 1, minutes: 1440, nextReviewAt: "2026-12-08T00:00:00.000Z" },
        5: { interval: 1, minutes: 1440, nextReviewAt: "2026-12-08T00:00:00.000Z" },
      },
    })

    Object.defineProperty(window.navigator, "onLine", {
      configurable: true,
      value: false,
    })

    const { result } = renderHook(() => useReviewSession())
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    await act(async () => {
      await result.current.rate(4)
    })
    await act(async () => {
      await result.current.rate(5)
    })

    expect(reviewVocabularyApiMock).not.toHaveBeenCalled()
    const queued = idbStore.get(VOCAB_OFFLINE_QUEUE_KEY) as Array<{
      id: string
      quality: number
      clientReviewId: string
    }>
    expect(queued).toHaveLength(2)
    expect(queued[0].id).toBe("id-1")
    expect(queued[1].id).toBe("id-2")
    expect(queued[0].clientReviewId).toBeTruthy()
    expect(result.current.pendingOfflineCount).toBe(2)

    // Come back online and trigger online event
    Object.defineProperty(window.navigator, "onLine", {
      configurable: true,
      value: true,
    })
    await act(async () => {
      window.dispatchEvent(new Event("online"))
    })

    await waitFor(() => {
      expect(reviewVocabularyApiMock).toHaveBeenCalledTimes(2)
    })
    expect(reviewVocabularyApiMock.mock.calls[0][0]).toBe("id-1")
    expect(reviewVocabularyApiMock.mock.calls[1][0]).toBe("id-2")
    expect(result.current.pendingOfflineCount).toBe(0)
    expect(idbStore.get(VOCAB_OFFLINE_QUEUE_KEY)).toEqual([])
  })
})
