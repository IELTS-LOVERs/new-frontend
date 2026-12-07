import * as React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import TeacherSubmissionsPage from "./page"
import { useSubmissionsQuery } from "@/hooks/use-attempts"
import { usePendingGradingQuery, usePendingSpeakingQuery } from "@/hooks/use-grading"
import { useClassesQuery } from "@/hooks/use-classes"
import type { PendingWritingSubmission, TeacherSubmissionItem } from "@/lib/api/types"

const queryStore = new Map<string, string | number | null>()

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

vi.mock("nuqs", () => ({
  parseAsString: {
    withDefault: (fallback: string) => ({ defaultValue: fallback }),
  },
  parseAsInteger: {
    withDefault: (fallback: number) => ({ defaultValue: fallback }),
  },
  parseAsStringLiteral: () => ({
    withDefault: (fallback: string) => ({ defaultValue: fallback }),
  }),
  useQueryState: (key: string, parser?: { defaultValue?: string | number }) => {
    const initial = queryStore.has(key)
      ? (queryStore.get(key) ?? parser?.defaultValue ?? "")
      : (parser?.defaultValue ?? "")
    const [val, setVal] = React.useState<string | number>(initial)
    const setter = React.useCallback(
      (next: string | number | null) => {
        const resolved = next ?? parser?.defaultValue ?? ""
        queryStore.set(key, next)
        setVal(resolved)
        return Promise.resolve(new URLSearchParams())
      },
      [key, parser?.defaultValue]
    )
    return [val, setter] as const
  },
}))

vi.mock("@/hooks/use-attempts", () => ({
  useSubmissionsQuery: vi.fn(),
}))

vi.mock("@/hooks/use-grading", () => ({
  usePendingGradingQuery: vi.fn(),
  usePendingSpeakingQuery: vi.fn(),
}))

vi.mock("@/hooks/use-classes", () => ({
  useClassesQuery: vi.fn(),
}))

const SAMPLE_SUBMISSIONS: TeacherSubmissionItem[] = [
  {
    attemptId: "att-1",
    studentId: "st-1",
    studentName: "Nguyen Van A",
    studentEmail: "a@example.com",
    examId: "exam-1",
    examTitle: "Cambridge 19 Mock 1",
    examKind: "mock",
    scoringMode: "band",
    skills: ["listening", "reading", "writing"],
    partLabels: ["Listening", "Reading", "Writing"],
    startedAt: "2026-11-25T08:00:00Z",
    submittedAt: "2026-11-25T09:00:00Z",
    durationSeconds: 3600,
    overallBand: null,
    listeningBand: 7.0,
    readingBand: 7.5,
    writingBand: null,
    suspicious: false,
    writingGraded: false,
  },
]

const SAMPLE_PENDING: PendingWritingSubmission[] = [
  {
    attemptId: "att-1",
    studentName: "Nguyen Van A",
    studentEmail: "a@example.com",
    examTitle: "Cambridge 19 Mock 1",
    submittedAt: "2026-11-25T09:00:00Z",
    hasSuspiciousActivity: false,
  },
  {
    attemptId: "att-2",
    studentName: "Tran Thi B",
    studentEmail: "b@example.com",
    examTitle: "Writing Task 2 Practice",
    submittedAt: "2026-11-25T09:30:00Z",
    hasSuspiciousActivity: true,
  },
]

describe("TeacherSubmissionsPage (/teacher/submissions)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    queryStore.clear()

    vi.mocked(useClassesQuery).mockReturnValue({
      data: [{ id: "class-1", name: "IELTS 6.5", code: "C1", studentsCount: 10 }],
    } as unknown as ReturnType<typeof useClassesQuery>)

    vi.mocked(usePendingGradingQuery).mockReturnValue({
      data: { items: SAMPLE_PENDING, totalPending: 2 },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof usePendingGradingQuery>)

    vi.mocked(usePendingSpeakingQuery).mockReturnValue({
      data: {
        items: [
          {
            attemptId: "att-sp-1",
            studentName: "Pham Minh D",
            studentEmail: "d@example.com",
            examTitle: "Speaking Mock Full 1",
            submittedAt: "2026-11-25T11:00:00Z",
            hasSuspiciousActivity: false,
          },
        ],
        totalPending: 1,
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof usePendingSpeakingQuery>)

    vi.mocked(useSubmissionsQuery).mockImplementation((params) => {
      if (params?.suspicious === "true") {
        return {
          data: { items: [], page: 1, limit: 20, total: 0, totalPages: 1 },
          isLoading: false,
          isError: false,
          error: null,
          refetch: vi.fn(),
        } as unknown as ReturnType<typeof useSubmissionsQuery>
      }
      return {
        data: { items: SAMPLE_SUBMISSIONS, page: 1, limit: 20, total: 1, totalPages: 1 },
        isLoading: false,
        isError: false,
        error: null,
        refetch: vi.fn(),
      } as unknown as ReturnType<typeof useSubmissionsQuery>
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("hiển thị 4 tab cùng link 1-click tới /teacher/submissions/att-1 & /teacher/grading/att-1", () => {
    render(<TeacherSubmissionsPage />)

    expect(screen.getByRole("tab", { name: /Tất cả/i })).toBeTruthy()
    expect(screen.getByRole("tab", { name: /Chờ chấm Writing/i })).toBeTruthy()
    expect(screen.getByRole("tab", { name: /Đã chấm/i })).toBeTruthy()
    expect(screen.getByRole("tab", { name: /Cần kiểm tra/i })).toBeTruthy()

    const viewLink = screen.getByRole("link", { name: "Xem bài" })
    expect(viewLink.getAttribute("href")).toBe("/teacher/submissions/att-1")

    const gradeLink = screen.getByRole("link", { name: "Chấm ngay" })
    expect(gradeLink.getAttribute("href")).toBe("/teacher/grading/att-1")
    expect(screen.getByText("Đề thi thử")).toBeTruthy()

    // Không còn hack gọi query với limit: 1
    for (const call of vi.mocked(useSubmissionsQuery).mock.calls) {
      expect(call[0]?.limit).toBe(20)
    }
  })

  it("map ?tab=recent sang 'all', ?tab=pending sang 'pending_writing' và ?tab=graded gửi gradingStatus='graded'", () => {
    queryStore.set("tab", "recent")
    render(<TeacherSubmissionsPage />)
    expect(screen.getByRole("tab", { name: /Tất cả/i }).getAttribute("data-state")).toBe("active")

    cleanup()
    queryStore.set("tab", "pending")
    render(<TeacherSubmissionsPage />)
    expect(
      screen.getByRole("tab", { name: /Chờ chấm Writing/i }).getAttribute("data-state")
    ).toBe("active")

    cleanup()
    queryStore.set("tab", "graded")
    render(<TeacherSubmissionsPage />)
    expect(screen.getByRole("tab", { name: /Đã chấm/i }).getAttribute("data-state")).toBe("active")
    expect(useSubmissionsQuery).toHaveBeenCalledWith(
      expect.objectContaining({ gradingStatus: "graded" }),
      true
    )

    cleanup()
    queryStore.set("tab", "suspicious")
    render(<TeacherSubmissionsPage />)
    expect(
      screen.getByRole("tab", { name: /Cần kiểm tra/i }).getAttribute("data-state")
    ).toBe("active")
    expect(useSubmissionsQuery).toHaveBeenCalledWith(
      expect.objectContaining({ suspicious: "true" }),
      true
    )
  })

  it("truyền URL filters (examId, studentId, search, classId, page) vào useSubmissionsQuery và hiển thị chip xoá được", () => {
    queryStore.set("examId", "exam-1")
    queryStore.set("studentId", "st-1")
    queryStore.set("search", "Nguyen")
    queryStore.set("classId", "class-1")
    queryStore.set("page", 2)

    render(<TeacherSubmissionsPage />)

    expect(useSubmissionsQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        examId: "exam-1",
        studentId: "st-1",
        search: "Nguyen",
        classId: "class-1",
        page: 2,
      }),
      true
    )

    expect(screen.getByText(/Đề thi: Cambridge 19 Mock 1/)).toBeTruthy()
    expect(screen.getByText(/Học sinh: Nguyen Van A/)).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "Xoá bộ lọc" }))
    expect(queryStore.get("examId")).toBeNull()
    expect(queryStore.get("studentId")).toBeNull()
    expect(queryStore.get("search")).toBeNull()
    expect(queryStore.get("classId")).toBeNull()
    expect(queryStore.get("page")).toBeNull()
  })

  it("hiển thị Error state với nút Thử lại khi submissionsQuery lỗi", () => {
    const refetchMock = vi.fn()
    vi.mocked(useSubmissionsQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error("Server error"),
      refetch: refetchMock,
    } as unknown as ReturnType<typeof useSubmissionsQuery>)

    render(<TeacherSubmissionsPage />)

    expect(screen.getByText("Không tải được dữ liệu")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }))
    expect(refetchMock).toHaveBeenCalledTimes(1)
  })

  it("truyền filters (classId, examId, search, suspicious) vào usePendingGradingQuery và lọc tab pending_writing", () => {
    queryStore.set("tab", "pending_writing")
    queryStore.set("classId", "class-1")
    queryStore.set("examId", "exam-1")
    queryStore.set("suspicious", "true")

    render(<TeacherSubmissionsPage />)

    expect(usePendingGradingQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        classId: "class-1",
        examId: "exam-1",
        suspicious: "true",
      })
    )
    expect(useSubmissionsQuery).toHaveBeenCalledWith(expect.anything(), false)

    expect(screen.getByText("Nguyen Van A")).toBeTruthy()
    expect(screen.getByText("Tran Thi B")).toBeTruthy()

    const searchInput = screen.getByPlaceholderText("Tìm học sinh, email hoặc tên đề...")
    fireEvent.change(searchInput, { target: { value: "Tran Thi B" } })

    expect(screen.queryByText("Nguyen Van A")).toBeNull()
    expect(screen.getByText("Tran Thi B")).toBeTruthy()
  })

  it("chuẩn hoá khoảng trắng ở ?search mà không xoá ?page=2 sau debounce", () => {
    vi.useFakeTimers()
    try {
      queryStore.set("search", " Nguyen ")
      queryStore.set("page", 2)

      render(<TeacherSubmissionsPage />)
      act(() => {
        vi.advanceTimersByTime(350)
      })

      expect(queryStore.get("search")).toBe("Nguyen")
      expect(queryStore.get("page")).toBe(2)
    } finally {
      vi.useRealTimers()
    }
  })

  it("hiển thị huy hiệu 'Đang chấm bởi ...' trên hàng đang có activeClaim", () => {
    queryStore.set("tab", "pending_writing")
    vi.mocked(usePendingGradingQuery).mockReturnValue({
      data: {
        items: [
          {
            attemptId: "att-claimed",
            studentName: "Le Thi C",
            studentEmail: "c@example.com",
            examTitle: "Writing Mock 2",
            submittedAt: "2026-11-25T10:00:00Z",
            hasSuspiciousActivity: false,
            activeClaim: {
              teacherId: "t-2",
              teacherName: "Cô Lan",
              claimedAt: "2026-11-25T10:05:00Z",
              expiresAt: "2026-11-25T10:10:00Z",
            },
          },
        ],
        totalPending: 1,
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof usePendingGradingQuery>)

    render(<TeacherSubmissionsPage />)

    expect(screen.getByText(/Đang chấm bởi Cô Lan/i)).toBeTruthy()
  })

  it("hiển thị tab Chờ chấm Speaking và điều hướng sang /teacher/grading/speaking/[attemptId]", () => {
    queryStore.set("tab", "pending_speaking")

    render(<TeacherSubmissionsPage />)

    expect(usePendingSpeakingQuery).toHaveBeenCalled()
    expect(useSubmissionsQuery).toHaveBeenCalledWith(expect.anything(), false)
    expect(screen.getByText("Pham Minh D")).toBeTruthy()

    const links = screen.getAllByRole("link", { name: /Chấm ngay|Bắt đầu chấm bài/i })
    expect(links.some((a) => a.getAttribute("href") === "/teacher/grading/speaking/att-sp-1")).toBe(
      true
    )
  })
})
