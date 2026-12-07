import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, renderHook, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { AiJob } from "@/lib/api/types/ai"
import { computeAiJobRefetchInterval, useAiJob } from "./use-ai-job"

const mockGetAiJobApi = vi.fn()

vi.mock("@/lib/api/ai", () => ({
  getAiJobApi: (...args: unknown[]) => mockGetAiJobApi(...args),
  getMyAiQuotaApi: vi.fn(),
}))

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(QueryClientProvider, { client: queryClient }, children)
  }
}

function makeJob(status: AiJob["status"], overrides: Partial<AiJob> = {}): AiJob {
  return {
    id: "job-1",
    type: "writing_feedback",
    status,
    progress: status === "succeeded" ? 100 : 25,
    attempts: status === "queued" ? 0 : 1,
    createdAt: "2026-12-06T10:00:00.000Z",
    updatedAt: "2026-12-06T10:00:05.000Z",
    ...overrides,
  }
}

beforeEach(() => {
  mockGetAiJobApi.mockReset()
})

afterEach(() => {
  vi.useRealTimers()
})

describe("computeAiJobRefetchInterval", () => {
  it("returns backoff between 2000ms and 5000ms while queued or running", () => {
    expect(computeAiJobRefetchInterval("queued", 0)).toBe(2000)
    expect(computeAiJobRefetchInterval("running", 1)).toBeGreaterThanOrEqual(2000)
    expect(computeAiJobRefetchInterval("running", 1)).toBeLessThanOrEqual(5000)
    expect(computeAiJobRefetchInterval("running", 10)).toBe(5000)
  })

  it("returns false cleanly when status is terminal or undefined", () => {
    expect(computeAiJobRefetchInterval("succeeded", 0)).toBe(false)
    expect(computeAiJobRefetchInterval("failed", 0)).toBe(false)
    expect(computeAiJobRefetchInterval("cancelled", 0)).toBe(false)
    expect(computeAiJobRefetchInterval(undefined, 0)).toBe(false)
  })
})

describe("useAiJob", () => {
  it("polls while queued/running and stops cleanly once succeeded", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })

    mockGetAiJobApi
      .mockResolvedValueOnce(makeJob("queued"))
      .mockResolvedValueOnce(makeJob("running", { progress: 60, stage: "grading" }))
      .mockResolvedValueOnce(makeJob("succeeded", { resultRef: { collection: "writing_ai", id: "res-1" } }))

    const onSucceeded = vi.fn()
    const { result } = renderHook(() => useAiJob("job-1", { onSucceeded }), {
      wrapper: createWrapper(),
    })

    await waitFor(() => expect(result.current.data?.status).toBe("queued"))
    expect(mockGetAiJobApi).toHaveBeenCalledTimes(1)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500)
    })
    await waitFor(() => expect(result.current.data?.status).toBe("running"))
    expect(mockGetAiJobApi).toHaveBeenCalledTimes(2)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3500)
    })
    await waitFor(() => expect(result.current.data?.status).toBe("succeeded"))
    expect(mockGetAiJobApi).toHaveBeenCalledTimes(3)
    expect(onSucceeded).toHaveBeenCalledTimes(1)

    // Advance well past max backoff — must NOT poll again after terminal status
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000)
    })
    expect(mockGetAiJobApi).toHaveBeenCalledTimes(3)
  })

  it("stops polling cleanly on failed or cancelled status", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })

    mockGetAiJobApi
      .mockResolvedValueOnce(makeJob("running"))
      .mockResolvedValueOnce(
        makeJob("failed", { error: { code: "AI_PROVIDER_UNAVAILABLE", message: "Mất kết nối AI" } })
      )

    const onFailed = vi.fn()
    const { result } = renderHook(() => useAiJob("job-2", { onFailed }), {
      wrapper: createWrapper(),
    })

    await waitFor(() => expect(result.current.data?.status).toBe("running"))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500)
    })
    await waitFor(() => expect(result.current.data?.status).toBe("failed"))
    expect(onFailed).toHaveBeenCalledTimes(1)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000)
    })
    expect(mockGetAiJobApi).toHaveBeenCalledTimes(2)

    mockGetAiJobApi.mockReset()
    mockGetAiJobApi.mockResolvedValueOnce(makeJob("cancelled", { id: "job-3" }))
    const { result: cancelledResult } = renderHook(() => useAiJob("job-3"), {
      wrapper: createWrapper(),
    })
    await waitFor(() => expect(cancelledResult.current.data?.status).toBe("cancelled"))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000)
    })
    expect(mockGetAiJobApi).toHaveBeenCalledTimes(1)
  })

  it("stops polling immediately when getAiJobApi rejects (404/403)", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })

    mockGetAiJobApi.mockRejectedValue(
      Object.assign(new Error("Không tìm thấy tác vụ AI."), { status: 404 })
    )

    const { result } = renderHook(() => useAiJob("job-missing"), {
      wrapper: createWrapper(),
    })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(mockGetAiJobApi).toHaveBeenCalledTimes(1)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000)
    })
    expect(mockGetAiJobApi).toHaveBeenCalledTimes(1)
  })
})

describe("computeAiJobRefetchInterval edge cases", () => {
  it("backs off monotonically from 2000ms to 5000ms and stops on all terminal statuses", () => {
    expect(computeAiJobRefetchInterval("queued", -5)).toBe(2000)
    expect(computeAiJobRefetchInterval("queued", 0)).toBe(2000)
    expect(computeAiJobRefetchInterval("queued", 1)).toBe(2750)
    expect(computeAiJobRefetchInterval("running", 2)).toBe(3500)
    expect(computeAiJobRefetchInterval("running", 4)).toBe(5000)
    expect(computeAiJobRefetchInterval("running", 100)).toBe(5000)
    expect(computeAiJobRefetchInterval("succeeded", 10)).toBe(false)
    expect(computeAiJobRefetchInterval("failed", 10)).toBe(false)
    expect(computeAiJobRefetchInterval("cancelled", 10)).toBe(false)
  })
})
