import * as React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import AssignmentProgressPage from "./page"
import {
  useAssignmentProgressQuery,
  useDeleteAssignmentMutation,
  useUpdateAssignmentMutation,
} from "@/hooks/use-assignments"
import type { AssignmentProgress } from "@/lib/api/types"

const mockReplace = vi.fn()

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "assign-1" }),
  useRouter: () => ({ replace: mockReplace }),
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

vi.mock("nuqs", () => ({
  parseAsString: {
    withDefault: (fallback: string) => ({ defaultValue: fallback }),
  },
  useQueryState: (_key: string, parser?: { defaultValue?: string }) =>
    React.useState(parser?.defaultValue ?? "all"),
}))

vi.mock("@/lib/api/assignments", () => ({
  exportAssignmentCsvApi: vi.fn(),
}))

vi.mock("@/hooks/use-assignments", () => ({
  useAssignmentProgressQuery: vi.fn(),
  useUpdateAssignmentMutation: vi.fn(),
  useDeleteAssignmentMutation: vi.fn(),
}))

function mockProgress(data: AssignmentProgress) {
  vi.mocked(useAssignmentProgressQuery).mockReturnValue({
    data,
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useAssignmentProgressQuery>)
}

describe("AssignmentProgressPage (/teacher/assignments/[id])", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-11-25T12:00:00Z"))

    vi.mocked(useUpdateAssignmentMutation).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof useUpdateAssignmentMutation>)

    vi.mocked(useDeleteAssignmentMutation).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof useDeleteAssignmentMutation>)
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it("hiển thị '—' trước khi hydrate đồng hồ (now === 0), sau tick hiển thị countdown thật", async () => {
    mockProgress({
      id: "assign-1",
      examId: "exam-1",
      examTitle: "Mock Test 01",
      examSkills: ["listening", "reading"],
      className: "IELTS 6.5",
      deadline: "2026-11-25T13:05:00Z",
      maxAttempts: 1,
      status: "active",
      averageBand: 7.0,
      students: [],
    })

    render(<AssignmentProgressPage />)

    // Trước khi hydrate (now === 0): không flash ~55 năm
    expect(screen.queryByText(/Còn /)).toBeNull()
    expect(screen.queryByText("Đã quá hạn")).toBeNull()
    expect(screen.getByText("—")).toBeTruthy()

    await act(async () => {
      vi.advanceTimersByTime(0)
    })

    expect(screen.getByText("Còn 1:05:00")).toBeTruthy()
  })

  it("hiển thị 'Đã quá hạn' sau khi hydrate nếu deadline đã qua", async () => {
    mockProgress({
      id: "assign-1",
      examId: "exam-1",
      examTitle: "Mock Test Overdue",
      examSkills: ["listening", "reading"],
      className: "IELTS 6.5",
      deadline: "2026-11-25T11:00:00Z",
      maxAttempts: 1,
      status: "active",
      averageBand: 7.0,
      students: [],
    })

    render(<AssignmentProgressPage />)

    expect(screen.queryByText("Đã quá hạn")).toBeNull()
    expect(screen.getByText("—")).toBeTruthy()

    await act(async () => {
      vi.advanceTimersByTime(0)
    })

    expect(screen.getByText("Đã quá hạn")).toBeTruthy()
  })

  it("ẩn nút 'Chấm Writing' trên đề chỉ có Listening/Reading nhưng vẫn hiện 'Xem bài'", () => {
    mockProgress({
      id: "assign-1",
      examId: "exam-lr",
      examTitle: "Listening & Reading Practice",
      examSkills: ["listening", "reading"],
      className: "IELTS 6.5",
      deadline: null,
      maxAttempts: 1,
      status: "active",
      averageBand: 7.0,
      students: [
        {
          studentId: "s-1",
          studentName: "Nguyen A",
          studentEmail: "a@example.com",
          status: "submitted",
          listening: 7.0,
          reading: 7.0,
          writing: null,
          overall: 7.0,
          submittedAt: "2026-11-25T10:00:00Z",
          attemptId: "att-1",
          needsCheck: false,
        },
      ],
    })

    render(<AssignmentProgressPage />)

    const viewLink = screen.getByRole("link", { name: "Xem bài" })
    expect(viewLink.getAttribute("href")).toBe("/teacher/submissions/att-1")
    expect(screen.queryByRole("link", { name: "Chấm Writing" })).toBeNull()
  })

  it("hiện 'Chấm Writing' cho bài submitted/expired chưa chấm Writing, ẩn khi đã có điểm, và hiện 'Đang thi' khi in_progress", () => {
    mockProgress({
      id: "assign-1",
      examId: "exam-full",
      examTitle: "Full IELTS Mock",
      examSkills: ["listening", "reading", "writing"],
      className: "IELTS 7.0",
      deadline: null,
      maxAttempts: 1,
      status: "active",
      averageBand: 6.5,
      students: [
        {
          studentId: "s-1",
          studentName: "Hoc Sinh Cho Cham",
          studentEmail: "s1@example.com",
          status: "submitted",
          listening: 7.0,
          reading: 7.0,
          writing: null,
          overall: null,
          submittedAt: "2026-11-25T10:00:00Z",
          attemptId: "att-1",
          needsCheck: false,
        },
        {
          studentId: "s-2",
          studentName: "Hoc Sinh Da Cham",
          studentEmail: "s2@example.com",
          status: "submitted",
          listening: 7.0,
          reading: 7.5,
          writing: 6.5,
          overall: 7.0,
          submittedAt: "2026-11-25T10:05:00Z",
          attemptId: "att-2",
          needsCheck: false,
        },
        {
          studentId: "s-3",
          studentName: "Hoc Sinh Het Gio",
          studentEmail: "s3@example.com",
          status: "expired",
          listening: 6.0,
          reading: 6.0,
          writing: null,
          overall: null,
          submittedAt: "2026-11-25T11:00:00Z",
          attemptId: "att-3",
          needsCheck: false,
        },
        {
          studentId: "s-4",
          studentName: "Hoc Sinh Dang Thi",
          studentEmail: "s4@example.com",
          status: "in_progress",
          attemptId: null,
          needsCheck: false,
        },
      ],
    })

    render(<AssignmentProgressPage />)

    const viewLinks = screen.getAllByRole("link", { name: "Xem bài" })
    expect(viewLinks.map((el) => el.getAttribute("href"))).toEqual([
      "/teacher/submissions/att-1",
      "/teacher/submissions/att-2",
      "/teacher/submissions/att-3",
    ])

    const gradeLinks = screen.getAllByRole("link", { name: "Chấm Writing" })
    expect(gradeLinks.map((el) => el.getAttribute("href"))).toEqual([
      "/teacher/grading/att-1",
      "/teacher/grading/att-3",
    ])

    expect(screen.getByText("Đang thi")).toBeTruthy()
    expect(screen.queryByText("Chờ chấm")).toBeNull()

    const viewExamLink = screen.getByRole("link", { name: "Xem đề thi" })
    expect(viewExamLink.getAttribute("href")).toBe("/teacher/exams/exam-full")

    const viewSubmissionsLink = screen.getByRole("link", {
      name: "Xem bài nộp của đề này",
    })
    expect(viewSubmissionsLink.getAttribute("href")).toBe(
      "/teacher/submissions?examId=exam-full"
    )
  })

  it("chuyển hướng về /teacher/assignments sau khi xoá đợt giao thành công", async () => {
    const deleteMutateAsync = vi.fn().mockResolvedValue(undefined)
    vi.mocked(useDeleteAssignmentMutation).mockReturnValue({
      mutateAsync: deleteMutateAsync,
      isPending: false,
    } as unknown as ReturnType<typeof useDeleteAssignmentMutation>)

    mockProgress({
      id: "assign-1",
      examId: "exam-1",
      examTitle: "Mock Test 01",
      examSkills: ["reading"],
      className: "IELTS 6.5",
      deadline: null,
      maxAttempts: 1,
      status: "active",
      averageBand: null,
      students: [],
    })

    render(<AssignmentProgressPage />)

    fireEvent.click(screen.getByRole("button", { name: "Xoá" }))
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Xoá đợt giao" }))
    })

    expect(deleteMutateAsync).toHaveBeenCalledWith("assign-1")
    expect(mockReplace).toHaveBeenCalledWith("/teacher/assignments")
  })
})
