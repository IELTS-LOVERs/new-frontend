import * as React from "react"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import StudentClassDetailPage from "./page"
import type { ClassDetail, MyAssignment } from "@/lib/api/types"

const mockUseClassDetailQuery = vi.fn()
const mockUseMyAssignmentsQuery = vi.fn()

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
    _key: string,
    parser: { defaultValue: string }
  ) => [parser.defaultValue, vi.fn()],
}))

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
    open ? <div role="dialog">{children}</div> : null,
  DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
  DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
  DialogFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock("@/hooks/use-classes", () => ({
  useClassDetailQuery: (...args: unknown[]) => mockUseClassDetailQuery(...args),
  useLeaveClassMutation: () => ({ isPending: false, mutateAsync: vi.fn() }),
}))

vi.mock("@/hooks/use-assignments", () => ({
  useMyAssignmentsQuery: (...args: unknown[]) => mockUseMyAssignmentsQuery(...args),
}))

vi.mock("@/stores/auth.store", () => ({
  useAuthStore: () => ({ user: { id: "stu-1", fullName: "Học viên A" } }),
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
})

afterEach(() => {
  cleanup()
})

describe("StudentClassDetailPage", () => {
  it("never renders hardcoded mock attempt IDs and handles all submissionStatus + attemptId combinations", () => {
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

    expect(links).toContain("/exam/start/asg-not-started")
    expect(links).toContain("/exam/att-real-ip")
    expect(links).toContain("/exam/start/asg-ip-no-id")
    expect(links).toContain("/student/results/att-real-sub")
    expect(links).toContain("/student/results/att-real-exp")

    // Disabled buttons when submitted/expired lack attemptId
    const noAttemptBtn = screen.getByRole("button", { name: /Chưa có bài làm/i }) as HTMLButtonElement
    const expiredBtn = screen.getByRole("button", { name: /Đã quá hạn/i }) as HTMLButtonElement
    expect(noAttemptBtn.disabled).toBe(true)
    expect(expiredBtn.disabled).toBe(true)

    // Expired attempt with attemptId also renders scores
    expect(screen.getByText("Overall: 6")).toBeTruthy()
    expect(screen.getByText("Overall: 7.5")).toBeTruthy()
    // Expired filter pill shows count
    expect(screen.getByRole("button", { name: /Quá hạn \(2\)/i })).toBeTruthy()
  })
})
