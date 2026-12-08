import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { toast } from "sonner"
import StudentDashboardPage from "./page"

const mockUseStudentDashboardQuery = vi.fn()
const mockUseMyAttemptsQuery = vi.fn()
const mockUseStudentProgressQuery = vi.fn()
const mockUseClassesQuery = vi.fn()
const mockUseMyWarningsQuery = vi.fn()
const mockAcknowledgeMutate = vi.fn()

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("@/hooks/use-dashboard", () => ({
  useStudentDashboardQuery: (...args: unknown[]) => mockUseStudentDashboardQuery(...args),
}))

vi.mock("@/hooks/use-attempts", () => ({
  useMyAttemptsQuery: (...args: unknown[]) => mockUseMyAttemptsQuery(...args),
}))

vi.mock("@/hooks/use-analytics", () => ({
  useStudentProgressQuery: (...args: unknown[]) => mockUseStudentProgressQuery(...args),
}))

vi.mock("@/hooks/use-classes", () => ({
  useClassesQuery: (...args: unknown[]) => mockUseClassesQuery(...args),
}))

vi.mock("@/hooks/use-students", () => ({
  useMyWarningsQuery: (...args: unknown[]) => mockUseMyWarningsQuery(...args),
  useAcknowledgeWarningMutation: () => ({
    isPending: false,
    mutate: mockAcknowledgeMutate,
  }),
}))

vi.mock("@/stores/auth.store", () => ({
  useAuthStore: (selector: (s: { user: { id: string; fullName: string; targetBand: number } }) => unknown) =>
    selector({ user: { id: "stu-1", fullName: "Minh Anh", targetBand: 7.0 } }),
}))

vi.mock("@/components/shared/start-exam-dialog", () => ({
  StartExamDialog: ({
    open,
    target,
  }: {
    open: boolean
    onOpenChange: (open: boolean) => void
    target: { kind: string; assignment?: { examTitle?: string } } | null
  }) =>
    open && target ? (
      <div role="dialog" data-testid="start-exam-dialog">
        {target.kind === "assignment" ? target.assignment?.examTitle : ""}
      </div>
    ) : null,
}))

const sampleDashboard = {
  upcomingAssignments: [
    {
      id: "asg-1",
      examId: "ex-1",
      examTitle: "Cambridge 18 Test 1",
      classId: "cls-1",
      className: "IELTS 6.5",
      teacherName: "Cô Lan",
      durationMinutes: 60,
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      submissionStatus: "not_started",
      attemptId: null,
      scores: null,
    },
  ],
  recentAttempts: [
    {
      id: "att-1",
      status: "submitted",
      submittedAt: "2026-11-10T10:00:00Z",
      examTitle: "Recent Mock",
      scores: { listeningBand: 6.5, readingBand: 7.0, writingBand: 6.0, overallBand: 6.5 },
    },
  ],
}

const sampleProgress = {
  targetBand: 7.0,
  deltaFromTarget: -0.5,
  latest: { overall: 6.5, listening: 6.5, reading: 7.0, writing: 6.0 },
  points: [],
}

const sampleClasses = [
  { id: "cls-1", name: "IELTS 6.5", studentsCount: 15, teacher: { fullName: "Cô Lan" } },
]

beforeEach(() => {
  mockUseStudentDashboardQuery.mockReset()
  mockUseMyAttemptsQuery.mockReset()
  mockUseStudentProgressQuery.mockReset()
  mockUseClassesQuery.mockReset()
  mockUseMyWarningsQuery.mockReset()
  mockAcknowledgeMutate.mockReset()
  vi.mocked(toast.error).mockReset()

  mockUseMyAttemptsQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    isSuccess: true,
    data: { items: [] },
    refetch: vi.fn(),
  })
  mockUseMyWarningsQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    data: [],
    refetch: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

describe("StudentDashboardPage", () => {
  it("renders Greeting immediately even while all queries are loading independently", () => {
    mockUseStudentDashboardQuery.mockReturnValue({ isLoading: true, isError: false, refetch: vi.fn() })
    mockUseStudentProgressQuery.mockReturnValue({ isLoading: true, isError: false, refetch: vi.fn() })
    mockUseClassesQuery.mockReturnValue({ isLoading: true, isError: false, isSuccess: false, refetch: vi.fn() })

    render(<StudentDashboardPage />)

    expect(screen.getByText(/Minh Anh/)).toBeTruthy()
    expect(screen.getByText("Bài tập sắp đến hạn")).toBeTruthy()
    expect(screen.getByText("Lớp học đang tham gia")).toBeTruthy()
    expect(screen.getByText("Kết quả thi gần đây")).toBeTruthy()
  })

  it("shows QueryError + retry for failing classesQuery without false empty state or blocking dashboard/KPI", () => {
    const classesRefetch = vi.fn()
    mockUseStudentDashboardQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: sampleDashboard,
      refetch: vi.fn(),
    })
    mockUseStudentProgressQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: sampleProgress,
      refetch: vi.fn(),
    })
    mockUseClassesQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      isSuccess: false,
      error: new Error("Classes failed"),
      refetch: classesRefetch,
    })

    render(<StudentDashboardPage />)

    // Dashboard & KPI sections render normally
    expect(screen.getAllByText("Cambridge 18 Test 1").length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText("Recent Mock")).toBeTruthy()
    expect(screen.getByText("Mục tiêu và nhịp tuần")).toBeTruthy()
    expect(screen.getByText("Mục tiêu Band 7.0")).toBeTruthy()

    // False empty states must NOT render
    expect(screen.queryByText("Bạn chưa tham gia lớp học nào.")).toBeNull()
    expect(screen.queryByText("Bạn chưa tham gia lớp học nào")).toBeNull()

    // Classes error card renders and retry invokes classesQuery.refetch
    expect(screen.getByText("Không tải được danh sách lớp học.")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }))
    expect(classesRefetch).toHaveBeenCalledTimes(1)
  })

  it("shows independent QueryError + retry for progressQuery without blocking dashboard or classes", () => {
    const progressRefetch = vi.fn()
    mockUseStudentDashboardQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: sampleDashboard,
      refetch: vi.fn(),
    })
    mockUseStudentProgressQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: new Error("Progress failed"),
      refetch: progressRefetch,
    })
    mockUseClassesQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      isSuccess: true,
      data: sampleClasses,
      refetch: vi.fn(),
    })

    render(<StudentDashboardPage />)

    expect(screen.getByText("IELTS 6.5")).toBeTruthy()
    expect(screen.getAllByText("Cambridge 18 Test 1").length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText("Không tải được điểm số tiến độ.")).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }))
    expect(progressRefetch).toHaveBeenCalledTimes(1)
  })

  it("shows independent QueryError + retry for dashboardQuery while Greeting, KPIs, and classes stay visible", () => {
    const dashboardRefetch = vi.fn()
    mockUseStudentDashboardQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: new Error("Dashboard failed"),
      refetch: dashboardRefetch,
    })
    mockUseStudentProgressQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: sampleProgress,
      refetch: vi.fn(),
    })
    mockUseClassesQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      isSuccess: true,
      data: sampleClasses,
      refetch: vi.fn(),
    })

    render(<StudentDashboardPage />)

    expect(screen.getByText(/Minh Anh/)).toBeTruthy()
    expect(screen.getByText("Mục tiêu và nhịp tuần")).toBeTruthy()
    expect(screen.getByText("Mục tiêu Band 7.0")).toBeTruthy()
    expect(screen.getByText("IELTS 6.5")).toBeTruthy()

    expect(screen.getByText("Không tải được dữ liệu tổng quan.")).toBeTruthy()
    expect(screen.getByText("Không tải được danh sách bài tập sắp đến hạn.")).toBeTruthy()
    expect(screen.getByText("Không tải được kết quả thi gần đây.")).toBeTruthy()

    const retryButtons = screen.getAllByRole("button", { name: /Thử lại/i })
    expect(retryButtons).toHaveLength(3)
    fireEvent.click(retryButtons[0])
    expect(dashboardRefetch).toHaveBeenCalledTimes(1)
  })

  it("formats recentAttempts uniformly across practice scoringMode='band', raw L/R, writing-only raw, and rawScore fallback", () => {
    mockUseStudentDashboardQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      data: {
        upcomingAssignments: [],
        recentAttempts: [
          {
            id: "att-p-band",
            status: "submitted",
            submittedAt: "2026-11-12T10:00:00Z",
            examTitle: "Practice Band Mode",
            examKind: "practice",
            scoringMode: "band",
            correctCount: 30,
            wrongCount: 10,
            blankCount: 0,
            scores: { readingBand: 7.0, overallBand: 7.0 },
          },
          {
            id: "att-p-raw",
            status: "submitted",
            submittedAt: "2026-11-11T10:00:00Z",
            examTitle: "Practice Raw L/R",
            examKind: "practice",
            scoringMode: "raw",
            correctCount: 8,
            wrongCount: 2,
            blankCount: 0,
            totalPoints: 10,
            scores: {},
          },
          {
            id: "att-p-writing",
            status: "submitted",
            submittedAt: "2026-11-10T10:00:00Z",
            examTitle: "Writing Only Raw",
            examKind: "practice",
            scoringMode: "raw",
            exam: { id: "ex-w", title: "Writing Only Raw", kind: "practice", skills: ["writing"] },
            correctCount: 0,
            wrongCount: 0,
            blankCount: 0,
            totalPoints: 0,
            scores: {},
          },
          {
            id: "att-p-fallback",
            status: "submitted",
            submittedAt: "2026-11-09T10:00:00Z",
            examTitle: "Raw Fallback Attempt",
            examKind: "practice",
            scoringMode: "raw",
            rawScore: 14,
            totalPoints: 20,
            percentage: 70,
            scores: {},
          },
        ],
      },
    })
    mockUseStudentProgressQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: sampleProgress,
      refetch: vi.fn(),
    })
    mockUseClassesQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      isSuccess: true,
      data: sampleClasses,
      refetch: vi.fn(),
    })

    const { container } = render(<StudentDashboardPage />)

    expect(screen.getByText("Practice Band Mode")).toBeTruthy()
    expect(screen.getAllByText("7.0").length).toBeGreaterThanOrEqual(2)
    expect(container.textContent).not.toContain("30/40")
    expect(screen.getByText("8/10 (80%)")).toBeTruthy()
    expect(screen.getByText("14/20 (70%)")).toBeTruthy()
    expect(container.textContent).not.toContain("0/0")
  })

  it("renders Hero 'Đang làm dở' with 'Luyện tập' badge for unexpired free practice attempt even when upcomingAssignments is empty", () => {
    const future = new Date(Date.now() + 25 * 60_000).toISOString()
    mockUseStudentDashboardQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      data: { upcomingAssignments: [], recentAttempts: [] },
    })
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      isSuccess: true,
      data: {
        items: [
          {
            id: "att-practice-99",
            assignmentId: null,
            examKind: "practice",
            status: "in_progress",
            startedAt: new Date(Date.now() - 5 * 60_000).toISOString(),
            expiresAt: future,
            submittedAt: null,
            scores: {},
            exam: {
              id: "ex-p99",
              title: "Listening Part 2 Practice",
              durationMinutes: 15,
              kind: "practice",
            },
          },
        ],
      },
    })
    mockUseStudentProgressQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: sampleProgress,
      refetch: vi.fn(),
    })
    mockUseClassesQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      isSuccess: true,
      data: [],
      refetch: vi.fn(),
    })

    render(<StudentDashboardPage />)

    expect(screen.getByText("Đang làm dở")).toBeTruthy()
    expect(screen.getByText("Luyện tập")).toBeTruthy()
    expect(screen.getByText("Listening Part 2 Practice")).toBeTruthy()
    expect(screen.getByText("Tự luyện tập theo lộ trình cá nhân")).toBeTruthy()
    expect(screen.getByRole("link", { name: /Tiếp tục làm bài/i }).getAttribute("href")).toBe(
      "/exam/att-practice-99"
    )
  })

  it("ignores expired in_progress attempts and falls through to 'Việc tiếp theo'", () => {
    const past = new Date(Date.now() - 5 * 60_000).toISOString()
    mockUseStudentDashboardQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      data: sampleDashboard,
    })
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      isSuccess: true,
      data: {
        items: [
          {
            id: "att-expired-1",
            assignmentId: null,
            examKind: "practice",
            status: "in_progress",
            startedAt: new Date(Date.now() - 35 * 60_000).toISOString(),
            expiresAt: past,
            submittedAt: null,
            scores: {},
            exam: {
              id: "ex-old",
              title: "Expired Practice",
              durationMinutes: 30,
              kind: "practice",
            },
          },
        ],
      },
    })
    mockUseStudentProgressQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: sampleProgress,
      refetch: vi.fn(),
    })
    mockUseClassesQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      isSuccess: true,
      data: sampleClasses,
      refetch: vi.fn(),
    })

    render(<StudentDashboardPage />)

    expect(screen.queryByText("Expired Practice")).toBeNull()
    expect(screen.getByText("Việc tiếp theo")).toBeTruthy()
    expect(screen.getAllByText("Cambridge 18 Test 1").length).toBeGreaterThanOrEqual(1)
  })

  it("enriches assigned in_progress attempt with className/deadline and handles runtime null exam safely", () => {
    const future = new Date(Date.now() + 45 * 60_000).toISOString()
    mockUseStudentDashboardQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      data: {
        upcomingAssignments: [
          {
            ...sampleDashboard.upcomingAssignments[0],
            submissionStatus: "in_progress",
            attemptId: "att-assigned-1",
          },
        ],
        recentAttempts: [],
      },
    })
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      isSuccess: true,
      data: {
        items: [
          {
            id: "att-assigned-1",
            assignmentId: "asg-1",
            examKind: "mock",
            status: "in_progress",
            startedAt: new Date(Date.now() - 5 * 60_000).toISOString(),
            expiresAt: future,
            submittedAt: null,
            scores: {},
            exam: null,
          },
        ],
      },
    })
    mockUseStudentProgressQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: sampleProgress,
      refetch: vi.fn(),
    })
    mockUseClassesQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      isSuccess: true,
      data: sampleClasses,
      refetch: vi.fn(),
    })

    render(<StudentDashboardPage />)

    expect(screen.getByText("Bài thi được giao")).toBeTruthy()
    expect(screen.getAllByText(/Lớp IELTS 6\.5/)).toHaveLength(1)
    expect(screen.getAllByText("Cambridge 18 Test 1")).toHaveLength(1)
    expect(screen.getByText("Không còn bài tập nào khác sắp đến hạn.")).toBeTruthy()
    expect(screen.getAllByRole("link", { name: /Tiếp tục làm bài/i })[0].getAttribute("href")).toBe(
      "/exam/att-assigned-1"
    )
  })

  it("filters out in_progress attempts from Kết quả thi gần đây and falls back targetBand to 6.5", () => {
    mockUseStudentDashboardQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      data: {
        upcomingAssignments: [],
        recentAttempts: [
          {
            id: "att-active-in-recent",
            status: "in_progress",
            submittedAt: null,
            examTitle: "Active Unsubmitted Attempt",
            scores: {},
          },
          {
            id: "att-submitted-1",
            status: "submitted",
            submittedAt: "2026-11-10T10:00:00Z",
            examTitle: "Completed Reading Practice",
            scores: { readingBand: 7.5, overallBand: 7.5 },
          },
        ],
      },
    })
    mockUseStudentProgressQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { targetBand: null, deltaFromTarget: null, latest: {}, points: [] },
      refetch: vi.fn(),
    })
    mockUseClassesQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      isSuccess: true,
      data: sampleClasses,
      refetch: vi.fn(),
    })

    render(<StudentDashboardPage />)

    expect(screen.queryByText("Active Unsubmitted Attempt")).toBeNull()
    expect(screen.getByText("Completed Reading Practice")).toBeTruthy()
  })

  it("surfaces retryable error alerts for warningsQuery/myAttemptsQuery and toast on acknowledge failure", () => {
    const warningsRefetch = vi.fn()
    const attemptsRefetch = vi.fn()
    mockUseStudentDashboardQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      data: sampleDashboard,
    })
    mockUseStudentProgressQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: sampleProgress,
      refetch: vi.fn(),
    })
    mockUseClassesQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      isSuccess: true,
      data: sampleClasses,
      refetch: vi.fn(),
    })
    mockUseMyWarningsQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: new Error("Network down"),
      data: undefined,
      refetch: warningsRefetch,
    })
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      isSuccess: false,
      error: new Error("Attempts failed"),
      data: undefined,
      refetch: attemptsRefetch,
    })

    const { unmount } = render(<StudentDashboardPage />)

    expect(screen.getByText("Không tải được danh sách nhắc nhở.")).toBeTruthy()
    expect(screen.getByText("Không tải được bài đang làm dở.")).toBeTruthy()
    const retryButtons = screen.getAllByRole("button", { name: "Thử lại" })
    expect(retryButtons).toHaveLength(2)
    fireEvent.click(retryButtons[0])
    fireEvent.click(retryButtons[1])
    expect(warningsRefetch).toHaveBeenCalledTimes(1)
    expect(attemptsRefetch).toHaveBeenCalledTimes(1)
    unmount()

    // Test acknowledgeMutation onError toast
    mockUseMyWarningsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: [
        {
          id: "w-1",
          reason: "Hoàn thành bài tập về nhà",
          issuedByName: "Cô Lan",
          createdAt: "2026-11-20T00:00:00Z",
          acknowledgedAt: null,
        },
      ],
      refetch: vi.fn(),
    })
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      isSuccess: true,
      data: { items: [] },
      refetch: vi.fn(),
    })
    mockAcknowledgeMutate.mockImplementation((_id, opts: { onError?: (err: unknown) => void }) => {
      opts?.onError?.(new Error("Server error"))
    })

    render(<StudentDashboardPage />)
    fireEvent.click(screen.getByRole("button", { name: /Đã hiểu/i }))
    expect(toast.error).toHaveBeenCalledWith(
      "Không thể xác nhận nhắc nhở",
      expect.objectContaining({ description: expect.any(String) })
    )
  })

  it("opens StartExamDialog in-place when clicking 'Bắt đầu' and links recent history to /student/progress?tab=history", () => {
    mockUseStudentDashboardQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: sampleDashboard,
      refetch: vi.fn(),
    })
    mockUseStudentProgressQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: sampleProgress,
      refetch: vi.fn(),
    })
    mockUseClassesQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      isSuccess: true,
      data: sampleClasses,
      refetch: vi.fn(),
    })

    render(<StudentDashboardPage />)

    const historyLink = screen.getByRole("link", { name: /Toàn bộ lịch sử/i })
    expect(historyLink.getAttribute("href")).toBe("/student/progress?tab=history")

    fireEvent.click(screen.getByRole("button", { name: "Bắt đầu" }))
    const dialog = screen.getByTestId("start-exam-dialog")
    expect(dialog).toBeTruthy()
    expect(dialog.textContent).toContain("Cambridge 18 Test 1")
  })
})
