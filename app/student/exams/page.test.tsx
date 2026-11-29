import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import StudentExamsPage from "./page"
import type { MyAssignment } from "@/lib/api/types"

const mockUseMyAssignmentsQuery = vi.fn()
const mockQueryState: Record<string, string> = {}
const mockSetters: Record<string, ReturnType<typeof vi.fn>> = {}

function getQuerySetter(key: string) {
  if (!mockSetters[key]) {
    mockSetters[key] = vi.fn((next: string | null) => {
      mockQueryState[key] = next ?? ""
    })
  }
  return mockSetters[key]
}

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("nuqs", () => ({
  parseAsString: {
    withDefault: (def: string) => ({
      defaultValue: def,
      withOptions: () => ({ defaultValue: def }),
    }),
  },
  useQueryState: (key: string, parser: { defaultValue?: string }) => [
    mockQueryState[key] ?? parser?.defaultValue ?? "",
    getQuerySetter(key),
  ],
}))

vi.mock("@/hooks/use-assignments", () => ({
  useMyAssignmentsQuery: (...args: unknown[]) => mockUseMyAssignmentsQuery(...args),
}))

vi.mock("@/components/shared/start-exam-dialog", () => ({
  StartExamDialog: ({
    open,
    target,
  }: {
    open: boolean
    onOpenChange: (open: boolean) => void
    target: { kind: string; assignment?: MyAssignment } | null
  }) =>
    open && target ? (
      <div role="dialog" data-testid="start-exam-dialog">
        {target.kind === "assignment" ? target.assignment?.examTitle : ""}
      </div>
    ) : null,
}))

const makeAssignment = (
  overrides: Partial<MyAssignment> & { id: string; examTitle: string }
): MyAssignment => ({
  examId: "exam-1",
  classId: "cls-1",
  className: "IELTS 6.5",
  teacherName: "Cô Lan",
  durationMinutes: 60,
  deadline: "2026-12-01T00:00:00Z",
  submissionStatus: "not_started",
  attemptId: null,
  scores: null,
  examKind: "mock",
  ...overrides,
})

describe("StudentExamsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    for (const k of Object.keys(mockQueryState)) delete mockQueryState[k]
    mockQueryState.tab = "todo"
    mockUseMyAssignmentsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: [],
      refetch: vi.fn(),
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("does NOT render JoinClassDialog or 'Nhập mã lớp học' trigger on /student/exams", () => {
    render(<StudentExamsPage />)

    expect(screen.queryByRole("dialog")).toBeNull()
    expect(screen.queryByText("Nhập mã lớp học")).toBeNull()
  })

  it("renders EmptyState with CTAs to /student/practice and /student/classes when assignments list is empty", () => {
    render(<StudentExamsPage />)

    expect(screen.getByText("Chưa có đề thi nào cần làm")).toBeTruthy()
    const practiceLink = screen.getByRole("link", { name: "Luyện tập tự do" })
    const classesLink = screen.getByRole("link", { name: "Tham gia lớp học" })
    expect(practiceLink.getAttribute("href")).toBe("/student/practice")
    expect(classesLink.getAttribute("href")).toBe("/student/classes")
  })

  it("renders scores and 'Xem kết quả' link for expired assignment with attemptId, and disabled 'Đã quá hạn' without attemptId", () => {
    mockQueryState.tab = "expired"
    mockUseMyAssignmentsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      data: [
        makeAssignment({
          id: "asg-exp-1",
          examTitle: "Đề hết giờ có bài làm",
          submissionStatus: "expired",
          attemptId: "att-exp-1",
          scores: { overallBand: 6.5 },
        }),
        makeAssignment({
          id: "asg-exp-2",
          examTitle: "Đề quá hạn chưa làm",
          submissionStatus: "expired",
          attemptId: null,
          scores: null,
        }),
      ],
    })

    render(<StudentExamsPage />)

    expect(screen.getByText("Điểm tổng: 6.5")).toBeTruthy()
    const resultLink = screen.getByRole("link", { name: "Xem kết quả" })
    expect(resultLink.getAttribute("href")).toBe("/student/results/att-exp-1")
    const disabledBtn = screen.getByRole("button", { name: "Đã quá hạn" }) as HTMLButtonElement
    expect(disabledBtn.disabled).toBe(true)
  })

  it("renders SubmissionStatusBadge labels and uses <h2> (zero <h4> heading skip) for exam titles", () => {
    mockQueryState.tab = "todo"
    mockUseMyAssignmentsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      data: [
        makeAssignment({
          id: "asg-1",
          examTitle: "Cambridge 18 Test 1",
          submissionStatus: "not_started",
        }),
      ],
    })

    const { container, unmount } = render(<StudentExamsPage />)

    expect(screen.getByText("Chưa làm")).toBeTruthy()
    expect(container.querySelector("h2")?.textContent).toBe("Cambridge 18 Test 1")
    expect(container.querySelector("h4")).toBeNull()
    unmount()

    mockQueryState.tab = "in_progress"
    mockUseMyAssignmentsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      data: [
        makeAssignment({
          id: "asg-2",
          examTitle: "Cambridge 18 Test 2",
          submissionStatus: "in_progress",
          attemptId: "att-2",
        }),
      ],
    })
    render(<StudentExamsPage />)
    expect(screen.getByText("Đang làm")).toBeTruthy()
  })

  it("opens StartExamDialog in-place when clicking 'Bắt đầu làm' and respects ?status= / ?classId= query params", () => {
    mockQueryState.tab = ""
    mockQueryState.status = "not_started"
    mockQueryState.classId = "cls-2"
    mockUseMyAssignmentsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      data: [
        makeAssignment({
          id: "asg-1",
          examTitle: "Hidden Other Class Exam",
          classId: "cls-1",
          className: "IELTS 6.5",
          submissionStatus: "not_started",
        }),
        makeAssignment({
          id: "asg-2",
          examTitle: "Target Class Mock",
          classId: "cls-2",
          className: "IELTS 7.5",
          submissionStatus: "not_started",
        }),
      ],
    })

    render(<StudentExamsPage />)

    expect(screen.queryByText("Hidden Other Class Exam")).toBeNull()
    expect(screen.getByText("Target Class Mock")).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "Bắt đầu làm" }))
    const dialog = screen.getByTestId("start-exam-dialog")
    expect(dialog).toBeTruthy()
    expect(dialog.textContent).toContain("Target Class Mock")
  })
})
