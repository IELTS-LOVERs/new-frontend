import { act, renderHook, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { useLessonProgress } from "@/features/lesson-flow/hooks/use-lesson-progress"
import type { LessonProgressDto } from "@/lib/api/types"

const idbStore = new Map<string, unknown>()

vi.mock("idb-keyval", () => ({
  get: vi.fn(async (key: string) => idbStore.get(key)),
  set: vi.fn(async (key: string, val: unknown) => {
    idbStore.set(key, val)
  }),
  del: vi.fn(async (key: string) => {
    idbStore.delete(key)
  }),
}))

const updateLessonProgressApiMock = vi.fn()

vi.mock("@/lib/api/lesson", () => ({
  updateLessonProgressApi: (...args: unknown[]) => updateLessonProgressApiMock(...args),
}))

const baseServerProgress: LessonProgressDto = {
  currentStep: "dictation",
  completedSteps: [],
  dictation: { answers: { "seg-1:b1": "server-val" } },
  postVocabulary: { answers: {}, summaryText: "", summaryUsedCardIds: [] },
  completedAt: null,
}

describe("useLessonProgress", () => {
  beforeEach(() => {
    idbStore.clear()
    updateLessonProgressApiMock.mockReset()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("recovers dirty draft from IndexedDB over stale server data on mount", async () => {
    idbStore.set("lesson:attempt-1", {
      dirty: true,
      currentStep: "dictation",
      dictationAnswers: { "seg-1:b1": "local-dirty-val" },
      postVocabularyAnswers: {},
      summaryText: "local summary",
      summaryUsedCardIds: ["card-1"],
      updatedAt: Date.now(),
    })
    updateLessonProgressApiMock.mockResolvedValue({ progress: baseServerProgress })

    const { result } = renderHook(() =>
      useLessonProgress({
        attemptId: "attempt-1",
        serverProgress: baseServerProgress,
      })
    )

    await waitFor(() => {
      expect(result.current.hydrated).toBe(true)
    })

    expect(result.current.dictationAnswers["seg-1:b1"]).toBe("local-dirty-val")
    expect(result.current.summaryText).toBe("local summary")
    expect(result.current.summaryUsedCardIds).toEqual(["card-1"])
  })

  it("debounces PATCH calls by 800ms and marks unsynced when network fails", async () => {
    vi.useFakeTimers()
    updateLessonProgressApiMock.mockRejectedValueOnce(new Error("Network error"))

    const { result } = renderHook(() =>
      useLessonProgress({
        attemptId: "attempt-2",
        serverProgress: baseServerProgress,
      })
    )

    await act(async () => {
      await Promise.resolve()
    })

    act(() => {
      result.current.setDictationAnswer("seg-1:b1", "first")
      result.current.setDictationAnswer("seg-1:b1", "second")
    })

    expect(updateLessonProgressApiMock).not.toHaveBeenCalled()

    await act(async () => {
      vi.advanceTimersByTime(820)
      await Promise.resolve()
    })

    expect(updateLessonProgressApiMock).toHaveBeenCalledTimes(1)
    expect(updateLessonProgressApiMock).toHaveBeenCalledWith(
      "attempt-2",
      expect.objectContaining({
        dictationAnswers: expect.objectContaining({ "seg-1:b1": "second" }),
      })
    )
    expect(result.current.syncStatus).toBe("unsynced")
  })
})
