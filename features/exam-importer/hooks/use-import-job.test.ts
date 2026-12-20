import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, renderHook, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { ExamImportDetail } from "@/lib/api/types"
import { shouldPollImportJobStatus, useImportJob } from "./use-import-job"

const mockGetExamImportApi = vi.fn()

vi.mock("@/lib/api/exam-imports", () => ({
  getExamImportApi: (...args: unknown[]) => mockGetExamImportApi(...args),
}))

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(QueryClientProvider, { client: queryClient }, children)
  }
}

function makeDetail(status: ExamImportDetail["status"]): ExamImportDetail {
  return {
    id: "import-1",
    status,
    sourceType: "docx",
    source: { originalName: "cam18.docx", size: 12000 },
    hints: { kind: "practice", skill: "reading" },
    warnings: [],
    attemptCount: 0,
    createdAt: "2026-12-07T10:00:00.000Z",
    updatedAt: "2026-12-07T10:00:05.000Z",
  }
}

beforeEach(() => {
  mockGetExamImportApi.mockReset()
})

afterEach(() => {
  vi.useRealTimers()
})

describe("shouldPollImportJobStatus", () => {
  it("polls only while uploaded, extracting, or parsing", () => {
    expect(shouldPollImportJobStatus("uploaded")).toBe(true)
    expect(shouldPollImportJobStatus("extracting")).toBe(true)
    expect(shouldPollImportJobStatus("parsing")).toBe(true)
    expect(shouldPollImportJobStatus("ready")).toBe(false)
    expect(shouldPollImportJobStatus("failed")).toBe(false)
    expect(shouldPollImportJobStatus("committed")).toBe(false)
    expect(shouldPollImportJobStatus(undefined)).toBe(false)
  })
})

describe("useImportJob", () => {
  it("polls every 2s through uploaded/extracting/parsing and stops on ready", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })

    mockGetExamImportApi
      .mockResolvedValueOnce(makeDetail("uploaded"))
      .mockResolvedValueOnce(makeDetail("extracting"))
      .mockResolvedValueOnce(makeDetail("parsing"))
      .mockResolvedValueOnce(makeDetail("ready"))

    const { result } = renderHook(() => useImportJob("import-1"), {
      wrapper: createWrapper(),
    })

    await waitFor(() => expect(result.current.data?.status).toBe("uploaded"))
    expect(mockGetExamImportApi).toHaveBeenCalledTimes(1)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2050)
    })
    await waitFor(() => expect(result.current.data?.status).toBe("extracting"))
    expect(mockGetExamImportApi).toHaveBeenCalledTimes(2)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2050)
    })
    await waitFor(() => expect(result.current.data?.status).toBe("parsing"))
    expect(mockGetExamImportApi).toHaveBeenCalledTimes(3)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2050)
    })
    await waitFor(() => expect(result.current.data?.status).toBe("ready"))
    expect(mockGetExamImportApi).toHaveBeenCalledTimes(4)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000)
    })
    expect(mockGetExamImportApi).toHaveBeenCalledTimes(4)
  })

  it("stops polling on failed and committed", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })

    mockGetExamImportApi.mockResolvedValueOnce(makeDetail("failed"))
    const { result } = renderHook(() => useImportJob("import-failed"), {
      wrapper: createWrapper(),
    })
    await waitFor(() => expect(result.current.data?.status).toBe("failed"))

    await act(async () => {
      await vi.advanceTimersByTimeAsync(8_000)
    })
    expect(mockGetExamImportApi).toHaveBeenCalledTimes(1)
  })
})
