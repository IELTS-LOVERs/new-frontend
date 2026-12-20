import * as React from "react"
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import TeacherWritingGradingPage from "./page"
import {
  useAcquireGradingClaimMutation,
  useAttemptGradingViewQuery,
  usePendingGradingQuery,
  useGradeWritingMutation,
  useReleaseGradingClaimMutation,
} from "@/hooks/use-grading"
import { useAttemptEventsQuery } from "@/hooks/use-attempts"
import { useClassesQuery } from "@/hooks/use-classes"
import { useExamsQuery } from "@/hooks/use-exams"
import { ApiError } from "@/lib/api/client"
import type { AttemptGradingView } from "@/lib/api/types"
import { useAuthStore } from "@/stores/auth.store"
import {
  getGradingDraftStorageKey,
  GRADING_QUICK_SAVE_STORAGE_KEY,
  saveGradingDraft,
} from "./grading-helpers"

const mockPush = vi.fn()
const mockMutate = vi.fn()
const mockAcquireClaim = vi.fn()
const mockReleaseClaim = vi.fn()

vi.mock("@/features/writing-revision/components/lazy-revision-editor", async () => {
  const { RevisionEditor } = await import("@/features/writing-revision/components/revision-editor")
  return { LazyRevisionEditor: RevisionEditor }
})

vi.mock("next/navigation", () => ({
  useParams: () => ({ attemptId: "att-1" }),
  useRouter: () => ({ push: mockPush }),
}))

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: React.ReactNode
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock("@/hooks/use-grading", () => ({
  useAttemptGradingViewQuery: vi.fn(),
  usePendingGradingQuery: vi.fn(),
  useGradeWritingMutation: vi.fn(),
  useAcquireGradingClaimMutation: vi.fn(),
  useReleaseGradingClaimMutation: vi.fn(),
}))

vi.mock("@/hooks/use-attempts", () => ({
  useAttemptEventsQuery: vi.fn(),
}))

vi.mock("@/hooks/use-classes", () => ({
  useClassesQuery: vi.fn(),
}))

vi.mock("@/hooks/use-exams", () => ({
  useExamsQuery: vi.fn(),
}))

function makeGradingView(
  writingTasks: AttemptGradingView["writingTasks"],
  overrides: Partial<AttemptGradingView> = {}
): AttemptGradingView {
  return {
    attemptId: "att-1",
    student: {
      id: "stu-1",
      fullName: "Nguyen Van A",
    },
    examTitle: "Cambridge 19 Mock 1",
    submittedAt: "2026-11-25T10:00:00Z",
    writingTasks,
    ...overrides,
  }
}

async function renderGradingPage() {
  const utils = render(<TeacherWritingGradingPage />)
  await act(async () => {
    await Promise.resolve()
  })
  return utils
}

describe("TeacherWritingGradingPage (/teacher/grading/[attemptId])", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    if (!Element.prototype.scrollIntoView) {
      Element.prototype.scrollIntoView = vi.fn()
    }
    vi.mocked(usePendingGradingQuery).mockReturnValue({
      data: { items: [], totalPending: 0 },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof usePendingGradingQuery>)
    vi.mocked(useAttemptEventsQuery).mockReturnValue({
      data: { events: [] },
    } as unknown as ReturnType<typeof useAttemptEventsQuery>)
    vi.mocked(useClassesQuery).mockReturnValue({
      data: [{ id: "cls-1", name: "IELTS 6.5", code: "C1", studentsCount: 12 }],
    } as unknown as ReturnType<typeof useClassesQuery>)
    vi.mocked(useExamsQuery).mockReturnValue({
      data: {
        items: [{ id: "exam-1", title: "Cambridge 19 Mock 1" }],
      },
    } as unknown as ReturnType<typeof useExamsQuery>)
    vi.mocked(useGradeWritingMutation).mockReturnValue({
      mutate: mockMutate,
      isPending: false,
    } as unknown as ReturnType<typeof useGradeWritingMutation>)
    mockAcquireClaim.mockResolvedValue({
      claim: {
        attemptId: "att-1",
        kind: "writing",
        teacherId: "teacher-1",
        teacherName: "Cô Hoa",
        claimedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 5 * 60_000).toISOString(),
      },
      heldByMe: true,
    })
    mockReleaseClaim.mockResolvedValue({ released: true })
    vi.mocked(useAcquireGradingClaimMutation).mockReturnValue({
      mutateAsync: mockAcquireClaim,
      isPending: false,
    } as unknown as ReturnType<typeof useAcquireGradingClaimMutation>)
    vi.mocked(useReleaseGradingClaimMutation).mockReturnValue({
      mutateAsync: mockReleaseClaim,
      isPending: false,
    } as unknown as ReturnType<typeof useReleaseGradingClaimMutation>)
    useAuthStore.setState({
      user: {
        id: "teacher-1",
        email: "hoa@example.com",
        fullName: "Cô Hoa",
        role: "teacher",
        status: "active",
      },
    })
  })

  afterEach(() => {
    cleanup()
    useAuthStore.setState({ user: null, accessToken: null, isAuthenticated: false })
    vi.useRealTimers()
  })

  it("tính đúng previewOverall theo công thức roundIeltsBand((t1 + t2 * 2) / 3) khi có cả 2 task", async () => {
    vi.mocked(useAttemptGradingViewQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeGradingView([
        {
          task: 1,
          prompt: "Describe the chart",
          promptDoc: null,
          media: [],
          studentContent: "Task 1 essay",
          wordCount: 160,
        },
        {
          task: 2,
          prompt: "Discuss both views",
          promptDoc: null,
          media: [],
          studentContent: "Task 2 essay",
          wordCount: 270,
        },
      ]),
    } as unknown as ReturnType<typeof useAttemptGradingViewQuery>)

    const { container } = await renderGradingPage()

    expect(screen.getByText("(Task 1 + Task 2 × 2) / 3")).toBeTruthy()
    expect(screen.getByText("Điểm Band Task 1")).toBeTruthy()
    expect(screen.getByText("Điểm Band Task 2")).toBeTruthy()

    const buttons60 = screen.getAllByRole("button", { name: "6.0" })
    const buttons65 = screen.getAllByRole("button", { name: "6.5" })
    fireEvent.click(buttons60[0])
    fireEvent.click(buttons65[1])

    expect(container.textContent).toContain("6.5")

    const buttons75 = screen.getAllByRole("button", { name: "7.5" })
    fireEvent.click(buttons65[0])
    fireEvent.click(buttons75[1])

    const previewHeading = screen.getByText("Dự kiến Writing Band").closest("header")
    expect(previewHeading?.textContent).toContain("7.0")
  }, 15_000)

  it("tự động chọn tab Task 2, ẩn thẻ chấm Task 1 và tính band theo task duy nhất khi đề chỉ có Task 2", async () => {
    vi.mocked(useAttemptGradingViewQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeGradingView([
        {
          task: 2,
          prompt: "Some people believe technology isolates people.",
          promptDoc: null,
          media: [],
          studentContent: "My Task 2 essay body content",
          wordCount: 265,
        },
      ]),
    } as unknown as ReturnType<typeof useAttemptGradingViewQuery>)

    await renderGradingPage()

    expect(screen.getByText(/Chỉ có Task 2/)).toBeTruthy()
    expect(screen.getByText("Yêu cầu ≥ 250 từ")).toBeTruthy()
    expect(await screen.findByText("My Task 2 essay body content")).toBeTruthy()
    expect(screen.queryByText("Điểm Band Task 1")).toBeNull()
    expect(screen.getByText("Điểm Band Task 2")).toBeTruthy()
    expect(screen.getByText("Theo band Task duy nhất")).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "7.0" }))

    const previewHeading = screen.getByText("Dự kiến Writing Band").closest("header")
    expect(previewHeading?.textContent).toContain("7.0")
  }, 15_000)

  it("ẩn thẻ chấm Task 2 và tính band theo Task 1 khi đề chỉ có Task 1", async () => {
    vi.mocked(useAttemptGradingViewQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeGradingView([
        {
          task: 1,
          prompt: "Chart description prompt",
          promptDoc: null,
          media: [],
          studentContent: "My Task 1 report",
          wordCount: 155,
        },
      ]),
    } as unknown as ReturnType<typeof useAttemptGradingViewQuery>)

    await renderGradingPage()

    expect(screen.getByText(/Chỉ có Task 1/)).toBeTruthy()
    expect(screen.getByText("Điểm Band Task 1")).toBeTruthy()
    expect(screen.queryByText("Điểm Band Task 2")).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: "6.0" }))

    const previewHeading = screen.getByText("Dự kiến Writing Band").closest("header")
    expect(previewHeading?.textContent).toContain("6.0")
  }, 15_000)

  it("render promptDoc qua RichDocView kèm media và fallback về prompt khi promptDoc null", async () => {
    vi.mocked(useAttemptGradingViewQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeGradingView([
        {
          task: 1,
          prompt: "Fallback text should not replace doc",
          promptDoc: {
            type: "doc",
            content: [
              {
                type: "paragraph",
                content: [{ type: "text", text: "Rich prompt content from doc" }],
              },
            ],
          },
          media: [
            {
              id: "img-1",
              type: "image",
              url: "https://cdn.example.com/chart-1.png",
              originalName: "chart-1.png",
            },
          ],
          studentContent: "Student task 1 response",
          wordCount: 180,
        },
        {
          task: 2,
          prompt: "Plain fallback task 2 prompt",
          promptDoc: null,
          media: [],
          studentContent: "Student task 2 response",
          wordCount: 280,
        },
      ]),
    } as unknown as ReturnType<typeof useAttemptGradingViewQuery>)

    await renderGradingPage()

    expect(screen.getByText("Rich prompt content from doc")).toBeTruthy()
    expect(screen.queryByText("Fallback text should not replace doc")).toBeNull()
    const img = screen.getByAltText("chart-1.png") as HTMLImageElement
    expect(img.src).toBe("https://cdn.example.com/chart-1.png")

    const task2Tab = screen.getByRole("tab", { name: /Task 2/i })
    fireEvent.mouseDown(task2Tab)
    fireEvent.click(task2Tab)
    expect(screen.getByText("Plain fallback task 2 prompt")).toBeTruthy()
  }, 15_000)

  it("hiển thị 'Quay lại danh sách', 'Chi tiết bài nộp' và link nhật ký hành vi khi có sự kiện anti-cheat", async () => {
    vi.mocked(useAttemptGradingViewQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeGradingView(
        [
          {
            task: 2,
            prompt: "Essay prompt",
            promptDoc: null,
            media: [],
            studentContent: "Essay body",
            wordCount: 260,
          },
        ],
        { suspicious: true }
      ),
    } as unknown as ReturnType<typeof useAttemptGradingViewQuery>)

    vi.mocked(useAttemptEventsQuery).mockReturnValue({
      data: {
        events: [
          {
            id: "ev-1",
            type: "PASTE",
            timestamp: "2026-11-25T10:00:00Z",
          },
        ],
      },
    } as unknown as ReturnType<typeof useAttemptEventsQuery>)

    await renderGradingPage()

    expect(
      screen.getByRole("link", { name: /Quay lại danh sách/i }).getAttribute("href")
    ).toBe("/teacher/submissions")
    expect(
      screen.getByRole("link", { name: /Chi tiết bài nộp/i }).getAttribute("href")
    ).toBe("/teacher/submissions/att-1")

    const logLinks = screen.getAllByRole("link", { name: /nhật ký hành vi/i })
    expect(logLinks.length).toBeGreaterThanOrEqual(2)
    expect(
      logLinks.every((el) => el.getAttribute("href") === "/teacher/submissions/att-1?tab=log")
    ).toBe(true)
  }, 15_000)

  it("'Lưu & ở lại' gọi gradeWriting mà không điều hướng khỏi trang", async () => {
    vi.mocked(useAttemptGradingViewQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeGradingView([
        {
          task: 2,
          prompt: "Essay prompt",
          promptDoc: null,
          media: [],
          studentContent: "Essay body",
          wordCount: 260,
        },
      ]),
    } as unknown as ReturnType<typeof useAttemptGradingViewQuery>)

    mockMutate.mockImplementation((_payload, options) => {
      options?.onSuccess?.({ overallWritingScore: 7.0 })
    })

    await renderGradingPage()

    fireEvent.click(screen.getByRole("button", { name: "7.0" }))
    const stayButtons = screen.getAllByRole("button", { name: /Lưu & ở lại/i })
    fireEvent.click(stayButtons[0])
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận lưu điểm" }))

    expect(mockMutate).toHaveBeenCalledTimes(1)
    expect(mockPush).not.toHaveBeenCalled()
  }, 15_000)

  it("'Lưu & Chuyển bài kế' ưu tiên result.nextPendingAttemptId khi API trả về", async () => {
    vi.mocked(useAttemptGradingViewQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeGradingView(
        [
          {
            task: 2,
            prompt: "Essay prompt",
            promptDoc: null,
            media: [],
            studentContent: "Essay body",
            wordCount: 260,
          },
        ],
        {
          adjacentPending: { prevId: null, nextId: "att-2", remainingCount: 3 },
        }
      ),
    } as unknown as ReturnType<typeof useAttemptGradingViewQuery>)

    mockMutate.mockImplementation((_payload, options) => {
      options?.onSuccess?.({
        overallWritingScore: 6.5,
        nextPendingAttemptId: "att-99",
      })
    })

    await renderGradingPage()

    fireEvent.click(screen.getByRole("button", { name: "6.5" }))
    fireEvent.click(screen.getAllByRole("button", { name: /Lưu & Chuyển bài kế/i })[0])
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Xác nhận lưu điểm" }))
      await Promise.resolve()
    })

    expect(mockPush).toHaveBeenCalledWith("/teacher/grading/att-99")
  }, 15_000)

  it("'Lưu & Chuyển bài kế' fallback sang adjacentPending/hàng đợi khi result không có nextPendingAttemptId", async () => {
    vi.mocked(useAttemptGradingViewQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeGradingView(
        [
          {
            task: 2,
            prompt: "Essay prompt",
            promptDoc: null,
            media: [],
            studentContent: "Essay body",
            wordCount: 260,
          },
        ],
        {
          adjacentPending: { prevId: null, nextId: "att-2", remainingCount: 2 },
        }
      ),
    } as unknown as ReturnType<typeof useAttemptGradingViewQuery>)
    vi.mocked(usePendingGradingQuery).mockReturnValue({
      data: {
        items: [
          {
            attemptId: "att-1",
            studentName: "Nguyen Van A",
            studentEmail: "a@example.com",
            examTitle: "Test",
            submittedAt: "2026-11-25T10:00:00Z",
            hasSuspiciousActivity: false,
          },
          {
            attemptId: "att-3",
            studentName: "Tran Thi B",
            studentEmail: "b@example.com",
            examTitle: "Test",
            submittedAt: "2026-11-25T11:00:00Z",
            hasSuspiciousActivity: false,
          },
        ],
        totalPending: 2,
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof usePendingGradingQuery>)

    mockMutate.mockImplementation((_payload, options) => {
      options?.onSuccess?.({
        overallWritingScore: 6.5,
        nextPendingAttemptId: null,
      })
    })

    await renderGradingPage()

    fireEvent.click(screen.getByRole("button", { name: "6.5" }))
    fireEvent.click(screen.getAllByRole("button", { name: /Lưu & Chuyển bài kế/i })[0])
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Xác nhận lưu điểm" }))
      await Promise.resolve()
    })

    expect(mockPush).toHaveBeenCalledWith("/teacher/grading/att-2")
  }, 15_000)

  it("'Lưu & Chuyển bài kế' quay về /teacher/submissions khi hết bài chờ chấm", async () => {
    vi.mocked(useAttemptGradingViewQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeGradingView([
        {
          task: 2,
          prompt: "Essay prompt",
          promptDoc: null,
          media: [],
          studentContent: "Essay body",
          wordCount: 260,
        },
      ]),
    } as unknown as ReturnType<typeof useAttemptGradingViewQuery>)
    vi.mocked(usePendingGradingQuery).mockReturnValue({
      data: {
        items: [
          {
            attemptId: "att-1",
            studentName: "Nguyen Van A",
            studentEmail: "a@example.com",
            examTitle: "Test",
            submittedAt: "2026-11-25T10:00:00Z",
            hasSuspiciousActivity: false,
          },
        ],
        totalPending: 1,
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof usePendingGradingQuery>)

    mockMutate.mockImplementation((_payload, options) => {
      options?.onSuccess?.({ overallWritingScore: 6.5, nextPendingAttemptId: null })
    })

    await renderGradingPage()

    fireEvent.click(screen.getByRole("button", { name: "6.5" }))
    fireEvent.click(screen.getAllByRole("button", { name: /Lưu & Chuyển bài kế/i })[0])
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Xác nhận lưu điểm" }))
      await Promise.resolve()
    })

    expect(mockPush).toHaveBeenCalledWith("/teacher/submissions")
  }, 15_000)

  it("tự điền điểm và nhận xét từ data.existingReview khi chưa có bản nháp localStorage", async () => {
    vi.mocked(useAttemptGradingViewQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeGradingView(
        [
          {
            task: 1,
            prompt: "Chart prompt",
            promptDoc: null,
            media: [],
            studentContent: "Task 1 essay",
            wordCount: 160,
          },
          {
            task: 2,
            prompt: "Essay prompt",
            promptDoc: null,
            media: [],
            studentContent: "Task 2 essay",
            wordCount: 260,
          },
        ],
        {
          existingReview: {
            task1: { score: 6.0, comment: "Good overview" },
            task2: { score: 7.0, comment: "Strong arguments" },
            generalFeedback: "Keep practicing vocabulary",
          },
        }
      ),
    } as unknown as ReturnType<typeof useAttemptGradingViewQuery>)

    await renderGradingPage()

    expect(screen.getByText("Band 6.0")).toBeTruthy()
    expect(screen.getByText("Band 7.0")).toBeTruthy()
    expect(screen.getByDisplayValue("Good overview")).toBeTruthy()
    expect(screen.getByDisplayValue("Strong arguments")).toBeTruthy()
    expect(screen.getByDisplayValue("Keep practicing vocabulary")).toBeTruthy()
  }, 15_000)

  it("giữ nguyên điểm mới sau 'Lưu & ở lại' khi có draft localStorage + existingReview cũ và cập nhật sạch khi refetch xong", async () => {
    saveGradingDraft("att-1", {
      task1Score: "8.0",
      task1Comment: "Draft comment 8.0",
      task2Score: null,
      task2Comment: "",
      generalFeedback: "",
    })

    vi.mocked(useAttemptGradingViewQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeGradingView(
        [
          {
            task: 1,
            prompt: "Chart prompt",
            promptDoc: null,
            media: [],
            studentContent: "Task 1 essay",
            wordCount: 180,
          },
        ],
        {
          existingReview: {
            task1: { score: 5.0, comment: "Stale comment" },
            generalFeedback: "",
          },
        }
      ),
    } as unknown as ReturnType<typeof useAttemptGradingViewQuery>)

    mockMutate.mockImplementation((_payload, options) => {
      options?.onSuccess?.({ overallWritingScore: 8.0 })
    })

    const { rerender } = await renderGradingPage()
    expect(screen.getByText("Band 8.0")).toBeTruthy()
    expect(screen.queryByText("Band 5.0")).toBeNull()

    const stayButtons = screen.getAllByRole("button", { name: /Lưu & ở lại/i })
    fireEvent.click(stayButtons[0])
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận lưu điểm" }))

    expect(mockMutate).toHaveBeenCalledTimes(1)
    expect(localStorage.getItem(getGradingDraftStorageKey("att-1"))).toBeNull()
    expect(screen.getByText("Band 8.0")).toBeTruthy()

    vi.mocked(useAttemptGradingViewQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeGradingView(
        [
          {
            task: 1,
            prompt: "Chart prompt",
            promptDoc: null,
            media: [],
            studentContent: "Task 1 essay",
            wordCount: 180,
          },
        ],
        {
          existingReview: {
            task1: { score: 8.0, comment: "Saved from server" },
            generalFeedback: "",
          },
        }
      ),
    } as unknown as ReturnType<typeof useAttemptGradingViewQuery>)

    rerender(<TeacherWritingGradingPage />)
    expect(screen.getByText("Band 8.0")).toBeTruthy()
    expect(screen.getByDisplayValue("Saved from server")).toBeTruthy()
  }, 15_000)

  it("hỗ trợ Queue Rail (lọc từ khoá, chỉ bài cần kiểm tra, toggle ẩn/hiện) và hiển thị remainingCount", async () => {
    vi.useFakeTimers()
    vi.mocked(useAttemptGradingViewQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeGradingView(
        [
          {
            task: 2,
            prompt: "Essay prompt",
            promptDoc: null,
            media: [],
            studentContent: "Essay body",
            wordCount: 260,
          },
        ],
        {
          adjacentPending: { prevId: null, nextId: "att-2", remainingCount: 4 },
        }
      ),
    } as unknown as ReturnType<typeof useAttemptGradingViewQuery>)

    vi.mocked(usePendingGradingQuery).mockReturnValue({
      data: {
        items: [
          {
            attemptId: "att-1",
            studentName: "Nguyen Van A",
            studentEmail: "a@example.com",
            examTitle: "Cambridge 19 Mock 1",
            submittedAt: "2026-11-25T10:00:00Z",
            hasSuspiciousActivity: false,
          },
          {
            attemptId: "att-2",
            studentName: "Tran Thi B",
            studentEmail: "b@example.com",
            examTitle: "Cambridge 19 Mock 2",
            submittedAt: "2026-11-25T11:00:00Z",
            hasSuspiciousActivity: true,
          },
        ],
        totalPending: 4,
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof usePendingGradingQuery>)

    await renderGradingPage()

    expect(screen.getByText("Còn 4")).toBeTruthy()
    const currentItem = screen.getByRole("link", { name: /Nguyen Van A/i })
    expect(currentItem.getAttribute("aria-current")).toBe("page")

    const searchInput = screen.getByPlaceholderText("Tìm học sinh, đề...")
    fireEvent.change(searchInput, { target: { value: "Tran Thi B" } })
    act(() => {
      vi.advanceTimersByTime(300)
    })

    const suspiciousCheckbox = screen.getByRole("checkbox", { name: "Chỉ bài cần kiểm tra" })
    fireEvent.click(suspiciousCheckbox)

    expect(usePendingGradingQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({
        search: "Tran Thi B",
        suspicious: "true",
      })
    )

    fireEvent.click(screen.getByRole("button", { name: "Bật/tắt hàng đợi chấm bài" }))
    expect(screen.queryByRole("complementary", { name: "Hàng đợi chấm Writing" })).toBeNull()
  }, 15_000)

  it("tính tự động Band Task từ bộ tính 4 tiêu chí (TA/TR, CC, LR, GRA)", async () => {
    vi.mocked(useAttemptGradingViewQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeGradingView([
        {
          task: 2,
          prompt: "Essay prompt",
          promptDoc: null,
          media: [],
          studentContent: "Essay body",
          wordCount: 260,
        },
      ]),
    } as unknown as ReturnType<typeof useAttemptGradingViewQuery>)

    await renderGradingPage()

    fireEvent.click(screen.getByRole("button", { name: /Tính theo 4 tiêu chí/i }))

    const selectCriterion = (label: string, value: string) => {
      const trigger = screen.getByRole("combobox", { name: label })
      fireEvent.click(trigger)
      const option = screen.getByRole("option", { name: value })
      fireEvent.click(option)
    }

    selectCriterion("Task 2 TR", "6.0")
    selectCriterion("Task 2 CC", "7.0")
    selectCriterion("Task 2 LR", "7.0")
    selectCriterion("Task 2 GRA", "7.0")

    // (6.0 + 7.0 + 7.0 + 7.0) / 4 = 6.75 -> 7.0
    expect(screen.getByText("TB 7.0")).toBeTruthy()
    expect(screen.getByText("Band 7.0")).toBeTruthy()
  }, 15_000)

  it("bỏ qua hộp thoại xác nhận khi bật 'Lưu nhanh không hỏi lại' và lưu preference vào localStorage", async () => {
    vi.mocked(useAttemptGradingViewQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeGradingView([
        {
          task: 2,
          prompt: "Essay prompt",
          promptDoc: null,
          media: [],
          studentContent: "Essay body",
          wordCount: 260,
        },
      ]),
    } as unknown as ReturnType<typeof useAttemptGradingViewQuery>)

    mockMutate.mockImplementation((_payload, options) => {
      options?.onSuccess?.({ overallWritingScore: 7.5, nextPendingAttemptId: "att-2" })
    })

    await renderGradingPage()

    const quickSaveCheckbox = screen.getByRole("checkbox", { name: "Lưu nhanh không hỏi lại" })
    fireEvent.click(quickSaveCheckbox)
    expect(localStorage.getItem(GRADING_QUICK_SAVE_STORAGE_KEY)).toBe("true")

    fireEvent.click(screen.getByRole("button", { name: "7.5" }))
    await act(async () => {
      fireEvent.click(screen.getAllByRole("button", { name: /Lưu & Chuyển bài kế/i })[0])
      await Promise.resolve()
    })

    expect(screen.queryByText("Xác nhận lưu điểm?")).toBeNull()
    expect(mockMutate).toHaveBeenCalledTimes(1)
    expect(mockPush).toHaveBeenCalledWith("/teacher/grading/att-2")
  }, 15_000)

  it("ẩn Queue Rail mặc định trên mobile (< 1024px) và mở trong Sheet khi bấm nút Hàng đợi", async () => {
    const origMatchMedia = window.matchMedia
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: true,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))

    try {
      vi.mocked(useAttemptGradingViewQuery).mockReturnValue({
        isLoading: false,
        isError: false,
        data: makeGradingView([
          {
            task: 2,
            prompt: "Essay prompt",
            promptDoc: null,
            media: [],
            studentContent: "Essay body",
            wordCount: 260,
          },
        ]),
      } as unknown as ReturnType<typeof useAttemptGradingViewQuery>)

      vi.mocked(usePendingGradingQuery).mockReturnValue({
        data: {
          items: [
            {
              attemptId: "att-1",
              studentName: "Mobile Queue Student",
              studentEmail: "m@example.com",
              examTitle: "Cambridge 19 Mock 1",
              submittedAt: "2026-11-25T10:00:00Z",
              hasSuspiciousActivity: false,
            },
          ],
          totalPending: 1,
        },
        isLoading: false,
        isError: false,
        error: null,
        refetch: vi.fn(),
      } as unknown as ReturnType<typeof usePendingGradingQuery>)

      await renderGradingPage()

      expect(screen.queryByRole("complementary", { name: "Hàng đợi chấm Writing" })).toBeNull()
      expect(screen.queryByText("Mobile Queue Student")).toBeNull()

      fireEvent.click(screen.getByRole("button", { name: "Bật/tắt hàng đợi chấm bài" }))

      expect(screen.getByRole("dialog")).toBeTruthy()
      expect(screen.getByText("Mobile Queue Student")).toBeTruthy()
    } finally {
      window.matchMedia = origMatchMedia
    }
  }, 15_000)

  it("D6: không gọi useExamsQuery (enabled=false) khi giáo viên ở chế độ grader", async () => {
    useAuthStore.setState({
      user: {
        id: "grader-1",
        email: "grader@example.com",
        fullName: "Trợ giảng An",
        role: "teacher",
        status: "active",
        teacherProfile: { mode: "grader" },
      } as unknown as ReturnType<typeof useAuthStore.getState>["user"],
    })
    vi.mocked(useAttemptGradingViewQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeGradingView([
        {
          task: 2,
          prompt: "Essay prompt",
          promptDoc: null,
          media: [],
          studentContent: "Essay body",
          wordCount: 260,
        },
      ]),
    } as unknown as ReturnType<typeof useAttemptGradingViewQuery>)

    await renderGradingPage()

    expect(useExamsQuery).toHaveBeenCalledWith({ skill: "writing", limit: 50 }, false)
  }, 15_000)

  it("tự động claim khi vào Studio, giữ claim khi 'Lưu & ở lại', giải phóng claim khi 'Lưu & Chuyển bài kế' và chạy heartbeat 2 phút", async () => {
    vi.useFakeTimers()
    vi.mocked(useAttemptGradingViewQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeGradingView([
        {
          task: 2,
          prompt: "Essay prompt",
          promptDoc: null,
          media: [],
          studentContent: "Essay body",
          wordCount: 260,
        },
      ]),
    } as unknown as ReturnType<typeof useAttemptGradingViewQuery>)

    mockMutate.mockImplementation((_payload, options) => {
      options?.onSuccess?.({ overallWritingScore: 7.0, nextPendingAttemptId: "att-2" })
    })

    await renderGradingPage()

    expect(mockAcquireClaim).toHaveBeenCalledWith({ attemptId: "att-1", kind: "writing" })
    expect(screen.getByText("Bạn đang giữ quyền chấm")).toBeTruthy()

    await act(async () => {
      vi.advanceTimersByTime(120_000)
      await Promise.resolve()
    })
    expect(mockAcquireClaim).toHaveBeenCalledTimes(2)

    fireEvent.click(screen.getByRole("button", { name: "7.0" }))
    fireEvent.click(screen.getAllByRole("button", { name: /Lưu & ở lại/i })[0])
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận lưu điểm" }))

    expect(mockReleaseClaim).not.toHaveBeenCalled()

    fireEvent.click(screen.getAllByRole("button", { name: /Lưu & Chuyển bài kế/i })[0])
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Xác nhận lưu điểm" }))
      await Promise.resolve()
    })

    expect(mockReleaseClaim).toHaveBeenCalledWith({ attemptId: "att-1", kind: "writing" })
    expect(mockPush).toHaveBeenCalledWith("/teacher/grading/att-2")
  }, 15_000)

  it("hiển thị banner cảnh báo và vô hiệu hoá nút lưu khi giáo viên khác giữ claim; admin có nút Tiếp quản", async () => {
    const foreignClaim = {
      attemptId: "att-1",
      kind: "writing" as const,
      teacherId: "teacher-2",
      teacherName: "Cô Lan",
      claimedAt: new Date(Date.now() - 60_000).toISOString(),
      expiresAt: new Date(Date.now() + 4 * 60_000).toISOString(),
      heldByMe: false,
    }
    mockAcquireClaim.mockResolvedValue({
      claim: foreignClaim,
      heldByMe: false,
    })

    useAuthStore.setState({
      user: {
        id: "admin-1",
        email: "admin@example.com",
        fullName: "Admin",
        role: "admin",
        status: "active",
      },
    })

    vi.mocked(useAttemptGradingViewQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeGradingView(
        [
          {
            task: 2,
            prompt: "Essay prompt",
            promptDoc: null,
            media: [],
            studentContent: "Essay body",
            wordCount: 260,
          },
        ],
        { claim: foreignClaim }
      ),
    } as unknown as ReturnType<typeof useAttemptGradingViewQuery>)

    await renderGradingPage()

    expect(screen.getByText(/Đang được chấm bởi Cô Lan/i)).toBeTruthy()
    const saveStayBtn = screen.getAllByRole("button", { name: /Lưu & ở lại/i })[0] as HTMLButtonElement
    expect(saveStayBtn.disabled).toBe(true)

    mockAcquireClaim.mockResolvedValueOnce({
      claim: {
        ...foreignClaim,
        teacherId: "admin-1",
        teacherName: "Admin",
      },
      heldByMe: true,
    })

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Tiếp quản/i }))
      await Promise.resolve()
    })

    expect(mockReleaseClaim).not.toHaveBeenCalled()
    expect(mockAcquireClaim).toHaveBeenLastCalledWith({ attemptId: "att-1", kind: "writing", forceTakeOver: true })
  }, 15_000)

  it("gửi criteriaComments của 4 tiêu chí trong payload gradeWriting và xử lý lỗi 409 CONFLICT", async () => {
    vi.mocked(useAttemptGradingViewQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      data: makeGradingView([
        {
          task: 1,
          prompt: "Chart",
          promptDoc: null,
          media: [],
          studentContent: "Task 1 body",
          wordCount: 160,
        },
      ]),
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAttemptGradingViewQuery>)

    await renderGradingPage()

    fireEvent.click(screen.getByRole("button", { name: "6.5" }))
    fireEvent.change(
      screen.getByLabelText(/Nhận xét TA \(Task Achievement\) Task 1/i),
      { target: { value: "Nêu rõ xu hướng chính" } }
    )

    mockMutate.mockImplementation((_payload, options) => {
      options?.onError?.(new ApiError(409, "CONFLICT", "Bài làm đang được chấm bởi Cô Lan."))
    })

    fireEvent.click(screen.getAllByRole("button", { name: /Lưu & ở lại/i })[0])
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận lưu điểm" }))

    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        attemptId: "att-1",
        task1: expect.objectContaining({
          score: 6.5,
          criteriaComments: { ta: "Nêu rõ xu hướng chính", cc: "", lr: "", gra: "" },
        }),
      }),
      expect.any(Object)
    )
    expect(mockPush).not.toHaveBeenCalled()
  }, 15_000)
})
