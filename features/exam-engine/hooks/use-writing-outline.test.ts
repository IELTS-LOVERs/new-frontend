import { act, cleanup, renderHook, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { WritingOutlineDto } from "@/lib/api/types"
import * as attemptsApi from "@/lib/api/attempts"
import {
  createDefaultWritingOutline,
  flushAttemptWritingOutlines,
  useWritingOutline,
  type UseWritingOutlineOptions,
} from "./use-writing-outline"

const idbStore = new Map<string, unknown>()

vi.mock("idb-keyval", () => ({
  get: vi.fn((key: string) => Promise.resolve(idbStore.get(key))),
  set: vi.fn((key: string, value: unknown) => {
    idbStore.set(key, value)
    return Promise.resolve()
  }),
}))

vi.mock("@/lib/api/attempts", () => ({
  upsertWritingOutlineApi: vi.fn(),
}))

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe("useWritingOutline", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    idbStore.clear()
  })

  afterEach(() => {
    vi.useRealTimers()
    cleanup()
  })

  it("preserves edits without cross-contamination during rapid Task 1 <-> Task 2 switching (<2s)", async () => {
    const task1Save = deferred<{ outline: WritingOutlineDto }>()
    vi.mocked(attemptsApi.upsertWritingOutlineApi).mockReturnValueOnce(task1Save.promise)

    const { result, rerender } = renderHook(
      (props: UseWritingOutlineOptions) => useWritingOutline(props),
      {
        initialProps: {
          attemptId: "att-rapid",
          questionId: "q-task-1",
          task: 1,
          enabled: true,
        },
      }
    )

    act(() => {
      result.current.updateOutline({
        task1: {
          diagramAbout: "Bar chart of coffee sales",
          overview: "Upward trend",
          bodyGroups: [{ label: "Body 1", details: "2010-2015" }],
        },
      })
    })

    expect(result.current.outline.task1?.overview).toBe("Upward trend")
    expect(result.current.saveStatus).toBe("saving")

    // Switch to Task 2 before 2s debounce expires
    rerender({
      attemptId: "att-rapid",
      questionId: "q-task-2",
      task: 2,
      enabled: true,
    })

    // Task 2 has its own outline and does not inherit Task 1 data
    expect(result.current.outline.questionId).toBe("q-task-2")
    expect(result.current.outline.task).toBe(2)
    expect(result.current.outline.task1).toBeUndefined()
    expect(attemptsApi.upsertWritingOutlineApi).toHaveBeenCalledTimes(1)
    expect(attemptsApi.upsertWritingOutlineApi).toHaveBeenCalledWith(
      "att-rapid",
      expect.objectContaining({
        questionId: "q-task-1",
        task: 1,
        task1: expect.objectContaining({ overview: "Upward trend" }),
      })
    )

    // Switch back to Task 1 while Task 1 background save is still in flight
    rerender({
      attemptId: "att-rapid",
      questionId: "q-task-1",
      task: 1,
      enabled: true,
    })

    expect(result.current.outline.questionId).toBe("q-task-1")
    expect(result.current.outline.task1?.overview).toBe("Upward trend")

    await act(async () => {
      task1Save.resolve({
        outline: {
          questionId: "q-task-1",
          task: 1,
          task1: {
            diagramAbout: "Bar chart of coffee sales",
            overview: "Upward trend",
            bodyGroups: [{ label: "Body 1", details: "2010-2015" }],
          },
          updatedAt: "2026-12-11T05:10:00.000Z",
        },
      })
      await task1Save.promise
    })

    await waitFor(() => expect(result.current.saveStatus).toBe("saved"))
  })

  it("notifies onSynced after unmount and does not let stale serverOutline overwrite newer IDB outline on remount", async () => {
    const staleServerOutline: WritingOutlineDto = {
      questionId: "q-task-1",
      task: 1,
      task1: {
        diagramAbout: "Old diagram",
        overview: "Stale overview",
        bodyGroups: [{ label: "Body 1", details: "Old details" }],
      },
      updatedAt: "2026-12-11T05:00:00.000Z",
    }

    const savedFromServer: WritingOutlineDto = {
      questionId: "q-task-1",
      task: 1,
      task1: {
        diagramAbout: "New diagram",
        overview: "Fresh saved overview",
        bodyGroups: [{ label: "Body 1", details: "New details" }],
      },
      updatedAt: "2026-12-11T05:05:00.000Z",
    }

    const bgSave = deferred<{ outline: WritingOutlineDto }>()
    vi.mocked(attemptsApi.upsertWritingOutlineApi).mockReturnValueOnce(bgSave.promise)
    const onSynced = vi.fn()

    const firstMount = renderHook(
      (props: UseWritingOutlineOptions) => useWritingOutline(props),
      {
        initialProps: {
          attemptId: "att-race",
          questionId: "q-task-1",
          task: 1,
          serverOutline: staleServerOutline,
          enabled: true,
          onSynced,
        },
      }
    )

    act(() => {
      firstMount.result.current.updateOutline({
        task1: {
          diagramAbout: "New diagram",
          overview: "Fresh saved overview",
          bodyGroups: [{ label: "Body 1", details: "New details" }],
        },
      })
    })

    // Unmount Task 1 (e.g. switched to Task 2 or another section) before save resolves
    firstMount.unmount()

    // Background save finishes while unmounted
    await act(async () => {
      bgSave.resolve({ outline: savedFromServer })
      await bgSave.promise
      // Allow persistDraft promise microtask to settle
      await Promise.resolve()
    })

    expect(onSynced).toHaveBeenCalledWith(savedFromServer)

    // Remount Task 1 in a fresh hook instance while a stale serverOutline prop is still passed
    const secondMount = renderHook(
      (props: UseWritingOutlineOptions) => useWritingOutline(props),
      {
        initialProps: {
          attemptId: "att-race",
          questionId: "q-task-1",
          task: 1,
          serverOutline: staleServerOutline,
          enabled: true,
        },
      }
    )

    await waitFor(() => {
      expect(secondMount.result.current.outline.task1?.overview).toBe(
        "Fresh saved overview"
      )
    })
    expect(secondMount.result.current.saveStatus).toBe("saved")
  })

  it("preserves in-flight edits made while an earlier save is still awaiting the server", async () => {
    const firstSave = deferred<{ outline: WritingOutlineDto }>()
    const secondSave = deferred<{ outline: WritingOutlineDto }>()
    vi.mocked(attemptsApi.upsertWritingOutlineApi)
      .mockReturnValueOnce(firstSave.promise)
      .mockReturnValueOnce(secondSave.promise)

    const { result } = renderHook(() =>
      useWritingOutline({
        attemptId: "att-inflight",
        questionId: "q-task-2",
        task: 2,
        enabled: true,
      })
    )

    act(() => {
      result.current.updateOutline({
        task2: {
          position: "First position",
          organisation: "parallel",
          paragraphs: [{ point: "Idea 1" }, {}],
        },
      })
    })

    let flushPromise!: Promise<void>
    act(() => {
      flushPromise = result.current.flushOutline()
    })

    // Edit again while firstSave is in flight
    act(() => {
      result.current.updateOutline({
        task2: {
          position: "Updated in-flight position",
          organisation: "counter_argument",
          paragraphs: [{ point: "Idea 1" }, { point: "Idea 2" }],
        },
      })
    })

    await act(async () => {
      firstSave.resolve({
        outline: {
          ...createDefaultWritingOutline("q-task-2", 2),
          task2: {
            position: "First position",
            organisation: "parallel",
            paragraphs: [{ point: "Idea 1" }, {}],
          },
          updatedAt: "2026-12-11T05:01:00.000Z",
        },
      })
      await Promise.resolve()
    })

    // In-flight edit must remain and trigger a second API save
    expect(result.current.outline.task2?.position).toBe("Updated in-flight position")

    await act(async () => {
      secondSave.resolve({
        outline: {
          ...createDefaultWritingOutline("q-task-2", 2),
          task2: {
            position: "Updated in-flight position",
            organisation: "counter_argument",
            paragraphs: [{ point: "Idea 1" }, { point: "Idea 2" }],
          },
          updatedAt: "2026-12-11T05:02:00.000Z",
        },
      })
      await flushPromise
    })

    expect(attemptsApi.upsertWritingOutlineApi).toHaveBeenCalledTimes(2)
    expect(result.current.outline.task2?.position).toBe("Updated in-flight position")
    expect(result.current.saveStatus).toBe("saved")
  })

  it("flushes all pending outlines for the attempt via flushAttemptWritingOutlines before submit", async () => {
    vi.useFakeTimers()
    vi.mocked(attemptsApi.upsertWritingOutlineApi).mockImplementation(
      async (_attemptId, body) => ({
        outline: {
          questionId: body.questionId,
          task: body.task,
          task1: body.task1,
          task2: body.task2,
          updatedAt: "2026-12-11T05:20:00.000Z",
        },
      })
    )

    const task1Hook = renderHook(() =>
      useWritingOutline({
        attemptId: "att-submit",
        questionId: "q-1",
        task: 1,
        enabled: true,
      })
    )
    const task2Hook = renderHook(() =>
      useWritingOutline({
        attemptId: "att-submit",
        questionId: "q-2",
        task: 2,
        enabled: true,
      })
    )
    const otherAttemptHook = renderHook(() =>
      useWritingOutline({
        attemptId: "att-other",
        questionId: "q-9",
        task: 1,
        enabled: true,
      })
    )

    act(() => {
      task1Hook.result.current.updateOutline({
        task1: {
          diagramAbout: "Line graph",
          overview: "Steady rise",
          bodyGroups: [],
        },
      })
      task2Hook.result.current.updateOutline({
        task2: {
          position: "Agree completely",
          organisation: "parallel",
          paragraphs: [],
        },
      })
      otherAttemptHook.result.current.updateOutline({
        task1: {
          diagramAbout: "Other attempt",
          overview: "Should not flush",
          bodyGroups: [],
        },
      })
    })

    // Within 2s debounce window, nothing has been sent yet
    expect(attemptsApi.upsertWritingOutlineApi).not.toHaveBeenCalled()

    await act(async () => {
      await flushAttemptWritingOutlines("att-submit")
    })

    expect(attemptsApi.upsertWritingOutlineApi).toHaveBeenCalledTimes(2)
    expect(attemptsApi.upsertWritingOutlineApi).toHaveBeenCalledWith(
      "att-submit",
      expect.objectContaining({ questionId: "q-1", task: 1 })
    )
    expect(attemptsApi.upsertWritingOutlineApi).toHaveBeenCalledWith(
      "att-submit",
      expect.objectContaining({ questionId: "q-2", task: 2 })
    )
    expect(task1Hook.result.current.saveStatus).toBe("saved")
    expect(task2Hook.result.current.saveStatus).toBe("saved")
    expect(otherAttemptHook.result.current.saveStatus).toBe("saving")
  })
})
