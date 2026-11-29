import * as React from "react"
import { describe, expect, it, vi, beforeEach } from "vitest"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, renderHook } from "@testing-library/react"
import {
  useBulkCreateAssignmentMutation,
  useUpdateAssignmentMutation,
} from "./use-assignments"
import { bulkCreateAssignmentsApi, updateAssignmentApi } from "@/lib/api/assignments"
import { queryKeys } from "@/lib/api/query-keys"

vi.mock("@/lib/api/assignments", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/assignments")>()
  return {
    ...actual,
    updateAssignmentApi: vi.fn(),
    bulkCreateAssignmentsApi: vi.fn(),
  }
})

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(QueryClientProvider, { client: queryClient }, children)
  }
}

describe("useUpdateAssignmentMutation", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("hỗ trợ hook-level id và không gửi id trong body", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { mutations: { retry: false } },
    })
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries")
    vi.mocked(updateAssignmentApi).mockResolvedValueOnce({
      id: "a1",
      deadline: null,
      status: "active",
    })

    const { result } = renderHook(() => useUpdateAssignmentMutation("a1"), {
      wrapper: createWrapper(queryClient),
    })

    await act(async () => {
      await result.current.mutateAsync({ deadline: null })
    })

    expect(updateAssignmentApi).toHaveBeenCalledWith("a1", { deadline: null })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.assignments.detail("a1") })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.assignments.progress("a1") })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.assignments.all })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.all })
  })

  it("tách id khỏi payload khi gọi kiểu legacy useUpdateAssignmentMutation('')", async () => {
    const queryClient = new QueryClient()
    vi.mocked(updateAssignmentApi).mockResolvedValueOnce({
      id: "a2",
      deadline: null,
      status: "archived",
    })

    const { result } = renderHook(() => useUpdateAssignmentMutation(""), {
      wrapper: createWrapper(queryClient),
    })

    await act(async () => {
      await result.current.mutateAsync({ id: "a2", status: "archived" })
    })

    expect(updateAssignmentApi).toHaveBeenCalledWith("a2", { status: "archived" })
  })

  it("hỗ trợ dạng { id, payload } và báo lỗi nếu thiếu id", async () => {
    const queryClient = new QueryClient()
    vi.mocked(updateAssignmentApi).mockResolvedValueOnce({
      id: "a3",
      deadline: "2026-12-01T00:00:00.000Z",
      status: "active",
    })

    const { result } = renderHook(() => useUpdateAssignmentMutation(), {
      wrapper: createWrapper(queryClient),
    })

    await act(async () => {
      await result.current.mutateAsync({
        id: "a3",
        payload: { deadline: "2026-12-01T00:00:00.000Z" },
      })
    })

    expect(updateAssignmentApi).toHaveBeenCalledWith("a3", {
      deadline: "2026-12-01T00:00:00.000Z",
    })

    await expect(
      act(async () => {
        await result.current.mutateAsync({ status: "archived" })
      })
    ).rejects.toThrow("Thiếu mã bài tập")
  })
})

describe("useBulkCreateAssignmentMutation", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("gọi bulkCreateAssignmentsApi và invalidate assignments + dashboard", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { mutations: { retry: false } },
    })
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries")
    vi.mocked(bulkCreateAssignmentsApi).mockResolvedValueOnce({
      createdCount: 2,
      assignments: [
        {
          id: "a1",
          examId: "e1",
          classId: "c1",
          studentId: null,
          deadline: null,
          status: "active",
          maxAttempts: 1,
          shuffleQuestions: false,
          showScoreAfterSubmit: true,
        },
        {
          id: "a2",
          examId: "e1",
          classId: "c2",
          studentId: null,
          deadline: null,
          status: "active",
          maxAttempts: 1,
          shuffleQuestions: false,
          showScoreAfterSubmit: true,
        },
      ],
    })

    const { result } = renderHook(() => useBulkCreateAssignmentMutation(), {
      wrapper: createWrapper(queryClient),
    })

    const payload = {
      examId: "e1",
      classIds: ["c1", "c2"],
      maxAttempts: 1,
    }
    await act(async () => {
      await result.current.mutateAsync(payload)
    })

    expect(bulkCreateAssignmentsApi).toHaveBeenCalledWith(payload)
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["assignments"] })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["dashboard"] })
  })
})
