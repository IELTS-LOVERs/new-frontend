import * as React from "react"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import StudentClassDetailPage from "./page"
import type { ClassDetail, MyAssignment } from "@/lib/api/types"

const mockUseClassDetailQuery = vi.fn()
const mockUseMyAssignmentsQuery = vi.fn()
const mockLeaveMutateAsync = vi.fn()
let mockLeaveIsPending = false
let mockTab = "assignments"
let mockStatus = "all"
const mockSetTab = vi.fn((next: string | null) => {
  mockTab = next ?? "assignments"
})
const mockSetStatus = vi.fn((next: string | null) => {
  mockStatus = next ?? "all"
})

vi.mock("next/navigation", () => ({
  useParams: () => ({ classId: "cls-1" }),
  useRouter: () => ({ push: vi.fn() }),
}))

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("nuqs", () => ({
  parseAsString: {
    withDefault: (def: string) => ({ defaultValue: def }),
  },
  useQueryState: (
    key: string,
    parser: { defaultValue: string }
  ) => {
    if (key === "tab") return [mockTab, mockSetTab]
    if (key === "status") return [mockStatus, mockSetStatus]
    return [parser.defaultValue, vi.fn()]
  },
}))

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

vi.mock("@/components/ui/alert-dialog", () => {
  const AlertCtx = React.createContext<{
    open: boolean
    onOpenChange?: (open: boolean) => void
  }>({ open: false })

  return {
    AlertDialog: ({
      open,
      onOpenChange,
      children,
    }: {
      open: boolean
      onOpenChange?: (open: boolean) => void
      children: React.ReactNode
    }) => (
      <AlertCtx.Provider value={{ open, onOpenChange }}>
        {children}
      </AlertCtx.Provider>
    ),
    AlertDialogContent: ({ children }: { children: React.ReactNode }) => {
      const ctx = React.useContext(AlertCtx)
      return ctx.open ? (
        <div role="alertdialog">
          <button
            type="button"
            data-testid="alertdialog-escape"
            onClick={() => ctx.onOpenChange?.(false)}
          >
            Escape
          </button>
          {children}
        </div>
      ) : null
    },
    AlertDialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    AlertDialogFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    AlertDialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
    AlertDialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
    AlertDialogCancel: ({
      children,
      disabled,
    }: {
      children: React.ReactNode
      disabled?: boolean
    }) => {
      const ctx = React.useContext(AlertCtx)
      return (
        <button
          type="button"
          disabled={disabled}
          onClick={() => ctx.onOpenChange?.(false)}
        >
          {children}
        </button>
      )
    },
    AlertDialogAction: ({
      children,
      disabled,
      onClick,
    }: {
      children: React.ReactNode
      disabled?: boolean
      onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void
    }) => (
      <button type="button" disabled={disabled} onClick={onClick}>
        {children}
      </button>
    ),
  }
})

vi.mock("@/hooks/use-classes", () => ({
  useClassDetailQuery: (...args: unknown[]) => mockUseClassDetailQuery(...args),
  useLeaveClassMutation: () => ({
    isPending: mockLeaveIsPending,
    mutateAsync: mockLeaveMutateAsync,
  }),
}))

vi.mock("@/hooks/use-assignments", () => ({
  useMyAssignmentsQuery: (...args: unknown[]) => mockUseMyAssignmentsQuery(...args),
}))

vi.mock("@/stores/auth.store", () => ({
  useAuthStore: () => ({ user: { id: "stu-1", fullName: "Học viên A" } }),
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

const sampleClass: ClassDetail = {
  id: "cls-1",
  name: "IELTS 6.5+",
  code: "ABC123",
  description: "Lớp luyện thi",
  studentsCount: 10,
  teacher: { id: "t1", fullName: "Cô Lan" },
  students: [],
}

const makeAssignment = (
  overrides: Partial<MyAssignment> & { id: string; examTitle: string }
): MyAssignment => ({
  examId: "exam-1",
  classId: "cls-1",
  className: "IELTS 6.5+",
  teacherName: "Cô Lan",
  durationMinutes: 60,
  deadline: "2026-12-01T00:00:00Z",
  submissionStatus: "not_started",
  attemptId: null,
  scores: null,
  ...overrides,
})

beforeEach(() => {
  mockUseClassDetailQuery.mockReset()
  mockUseMyAssignmentsQuery.mockReset()
  mockLeaveMutateAsync.mockReset()
  mockLeaveIsPending = false
  mockTab = "assignments"
  mockStatus = "all"
})

afterEach(() => {
  cleanup()
})

describe("StudentClassDetailPage", () => {
  it("never renders hardcoded mock attempt IDs and handles all submissionStatus + attemptId combinations", { timeout: 15_000 }, () => {
    const assignments: MyAssignment[] = [
      makeAssignment({
        id: "asg-not-started",
        examTitle: "Đề 1 - Chưa làm",
        submissionStatus: "not_started",
        attemptId: null,
      }),
      makeAssignment({
        id: "asg-ip-with-id",
        examTitle: "Đề 2 - Đang làm có attemptId",
        submissionStatus: "in_progress",
        attemptId: "att-real-ip",
      }),
      makeAssignment({
        id: "asg-ip-no-id",
        examTitle: "Đề 3 - Đang làm thiếu attemptId",
        submissionStatus: "in_progress",
        attemptId: null,
      }),
      makeAssignment({
        id: "asg-sub-with-id",
        examTitle: "Đề 4 - Đã nộp có attemptId",
        submissionStatus: "submitted",
        attemptId: "att-real-sub",
        scores: { listeningBand: 7.0, readingBand: 7.5, overallBand: 7.5 },
      }),
      makeAssignment({
        id: "asg-sub-no-id",
        examTitle: "Đề 5 - Đã nộp thiếu attemptId",
        submissionStatus: "submitted",
        attemptId: null,
      }),
      makeAssignment({
        id: "asg-exp-with-id",
        examTitle: "Đề 6 - Hết giờ có attemptId",
        submissionStatus: "expired",
        attemptId: "att-real-exp",
        scores: { listeningBand: 6.0, overallBand: 6.0 },
      }),
      makeAssignment({
        id: "asg-exp-no-id",
        examTitle: "Đề 7 - Quá hạn chưa làm",
        submissionStatus: "expired",
        attemptId: null,
      }),
    ]

    mockUseClassDetailQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: sampleClass,
      refetch: vi.fn(),
    })
    mockUseMyAssignmentsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: assignments,
      refetch: vi.fn(),
    })

    const { container } = render(<StudentClassDetailPage />)

    // Never contains hardcoded fallback mock attempt IDs
    expect(container.innerHTML).not.toContain("att-in-progress-03")
    expect(container.innerHTML).not.toContain("att-101")

    const links = Array.from(container.querySelectorAll("a")).map((a) =>
      a.getAttribute("href")
    )

    expect(links).toContain("/exam/att-real-ip")
    expect(links).toContain("/student/results/att-real-sub")
    expect(links).toContain("/student/results/att-real-exp")

    // Clicking "Bắt đầu làm bài" opens StartExamDialog in-place for not_started assignment
    fireEvent.click(screen.getByRole("button", { name: "Bắt đầu làm bài" }))
    expect(screen.getByTestId("start-exam-dialog").textContent).toContain("Đề 1 - Chưa làm")

    // Clicking "Tiếp tục làm bài" button (when in_progress lacks attemptId) opens StartExamDialog
    fireEvent.click(screen.getByRole("button", { name: "Tiếp tục làm bài" }))
    expect(screen.getByTestId("start-exam-dialog").textContent).toContain(
      "Đề 3 - Đang làm thiếu attemptId"
    )

    // Disabled buttons when submitted/expired lack attemptId
    const noAttemptBtn = screen.getByRole("button", { name: /Chưa có bài làm/i }) as HTMLButtonElement
    const expiredBtn = screen.getByRole("button", { name: /Đã quá hạn/i }) as HTMLButtonElement
    expect(noAttemptBtn.disabled).toBe(true)
    expect(expiredBtn.disabled).toBe(true)

    // Expired attempt with attemptId also renders scores
    expect(screen.getByText("Tổng điểm: 6")).toBeTruthy()
    expect(screen.getByText("Tổng điểm: 7.5")).toBeTruthy()
    // Expired filter pill shows count
    expect(screen.getByRole("button", { name: /Quá hạn \(2\)/i })).toBeTruthy()
  })

  it("hides assignment status filter pills when tab === 'members'", () => {
    mockUseClassDetailQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: sampleClass,
      refetch: vi.fn(),
    })
    mockUseMyAssignmentsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: [
        makeAssignment({
          id: "asg-1",
          examTitle: "Đề 1",
          submissionStatus: "not_started",
        }),
      ],
      refetch: vi.fn(),
    })

    const { unmount } = render(<StudentClassDetailPage />)
    expect(screen.getByRole("button", { name: "Tất cả" })).toBeTruthy()
    expect(screen.getByRole("button", { name: /Cần làm \(1\)/i })).toBeTruthy()
    unmount()

    mockTab = "members"
    render(<StudentClassDetailPage />)
    expect(screen.queryByRole("button", { name: "Tất cả" })).toBeNull()
    expect(screen.queryByRole("button", { name: /Cần làm/i })).toBeNull()
    expect(screen.queryByRole("button", { name: /Quá hạn/i })).toBeNull()
  })

  it("never renders classmate email PII or Email header in the student-facing Members table", () => {
    mockTab = "members"
    mockUseClassDetailQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      data: {
        ...sampleClass,
        studentsCount: 2,
        students: [
          {
            id: "stu-1",
            email: "me@test.com",
            fullName: "Học viên A",
            targetBand: 7.0,
          },
          {
            id: "stu-2",
            email: "classmate.secret@test.com",
            fullName: "Bạn Học B",
            targetBand: 6.5,
          },
        ],
      },
    })
    mockUseMyAssignmentsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: [],
      refetch: vi.fn(),
    })

    const { container } = render(<StudentClassDetailPage />)

    expect(screen.getByText("Học viên A")).toBeTruthy()
    expect(screen.getByText("Bạn")).toBeTruthy()
    expect(screen.getByText("Bạn Học B")).toBeTruthy()
    expect(screen.getByText("Band 6.5")).toBeTruthy()
    expect(screen.queryByText("Email")).toBeNull()
    expect(container.textContent).not.toContain("classmate.secret@test.com")
    expect(container.textContent).not.toContain("me@test.com")
  })

  it("opens AlertDialog for LeaveClass, guards close/cancel while pending, and calls mutateAsync on confirm", async () => {
    mockUseClassDetailQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: sampleClass,
      refetch: vi.fn(),
    })
    mockUseMyAssignmentsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: [],
      refetch: vi.fn(),
    })
    mockLeaveMutateAsync.mockResolvedValueOnce({})

    const { rerender } = render(<StudentClassDetailPage />)

    fireEvent.click(screen.getByRole("button", { name: "Rời lớp" }))
    expect(screen.getByRole("alertdialog")).toBeTruthy()
    expect(screen.getByText("Rời lớp học?")).toBeTruthy()

    // Cancel closes dialog when not pending
    fireEvent.click(screen.getByRole("button", { name: "Hủy" }))
    expect(screen.queryByRole("alertdialog")).toBeNull()

    // Re-open and test pending guard
    fireEvent.click(screen.getByRole("button", { name: "Rời lớp" }))
    mockLeaveIsPending = true
    rerender(<StudentClassDetailPage />)

    expect((screen.getByRole("button", { name: "Hủy" }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByTestId("alertdialog-escape"))
    expect(screen.getByRole("alertdialog")).toBeTruthy()

    // Confirm when settled
    mockLeaveIsPending = false
    rerender(<StudentClassDetailPage />)
    const leaveButtons = screen.getAllByRole("button", { name: /Rời lớp/i })
    fireEvent.click(leaveButtons[leaveButtons.length - 1])

    await waitFor(() => {
      expect(mockLeaveMutateAsync).toHaveBeenCalledTimes(1)
    })
  })
})
