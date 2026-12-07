import * as React from "react"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { StudentProgressSheet } from "./student-progress-sheet"
import type { ClassRosterStudent } from "@/lib/api/types"
import { useAuthStore } from "@/stores/auth.store"

const mockUseStudentProgressQuery = vi.fn()

vi.mock("@/hooks/use-analytics", () => ({
  useStudentProgressQuery: (...args: unknown[]) => mockUseStudentProgressQuery(...args),
}))

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("@/components/ui/sheet", () => ({
  Sheet: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
    open ? <div role="dialog">{children}</div> : null,
  SheetContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SheetHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SheetTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
  SheetDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
}))

const sampleStudent: ClassRosterStudent = {
  id: "stu-1",
  fullName: "Nguyễn Văn An",
  email: "an@example.com",
  targetBand: 7.0,
  overall: 6.5,
  listening: 6.5,
  reading: 7.0,
  writing: 6.0,
  attemptsCount: 3,
}

beforeEach(() => {
  mockUseStudentProgressQuery.mockReset()
})

afterEach(() => {
  useAuthStore.setState({ user: null, accessToken: null, isAuthenticated: false })
  cleanup()
})

describe("StudentProgressSheet", () => {
  it("filters out points with null overall so 0 is never plotted on AreaChart", () => {
    mockUseStudentProgressQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        points: [
          { attemptId: "a1", submittedAt: "2026-11-01T10:00:00Z", overall: null },
          { attemptId: "a2", submittedAt: "2026-11-02T10:00:00Z", overall: 6.5 },
          { attemptId: "a3", submittedAt: "2026-11-03T10:00:00Z", overall: 7.0 },
        ],
      },
      refetch: vi.fn(),
    })

    const { container } = render(
      <StudentProgressSheet student={sampleStudent} onClose={vi.fn()} />
    )

    // AreaChart has a <linearGradient> inside <defs> — Radar/Radial do not
    const areaSvg = container.querySelector("linearGradient")?.closest("svg")
    expect(areaSvg).toBeTruthy()
    const circles = areaSvg?.querySelectorAll("circle") ?? []
    expect(circles).toHaveLength(2)
    expect(container.textContent).not.toContain("(0)")
    expect(container.textContent).toContain("(6.5)")
    expect(container.textContent).toContain("(7)")
  })

  it("renders empty state when all points have null overall", () => {
    mockUseStudentProgressQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        points: [
          { attemptId: "a1", submittedAt: "2026-11-01T10:00:00Z", overall: null },
          { attemptId: "a2", submittedAt: "2026-11-02T10:00:00Z", overall: undefined },
        ],
      },
      refetch: vi.fn(),
    })

    const { container } = render(
      <StudentProgressSheet student={sampleStudent} onClose={vi.fn()} />
    )

    expect(screen.getByText("Chưa có dữ liệu điểm tổng.")).toBeTruthy()
    expect(container.querySelector("linearGradient")).toBeNull()
  })

  it("lowers AreaChart min bound to 0 when valid overall scores are below 4", () => {
    mockUseStudentProgressQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        points: [
          { attemptId: "a1", submittedAt: "2026-11-01T10:00:00Z", overall: 3.5 },
          { attemptId: "a2", submittedAt: "2026-11-02T10:00:00Z", overall: 4.5 },
        ],
      },
      refetch: vi.fn(),
    })

    const { container } = render(
      <StudentProgressSheet student={sampleStudent} onClose={vi.fn()} />
    )

    const areaSvg = container.querySelector("linearGradient")?.closest("svg")
    expect(areaSvg).toBeTruthy()
    const circles = Array.from(areaSvg?.querySelectorAll("circle") ?? [])
    expect(circles).toHaveLength(2)
    for (const circle of circles) {
      const cy = Number(circle.getAttribute("cy"))
      expect(cy).toBeGreaterThanOrEqual(0)
      expect(cy).toBeLessThanOrEqual(160)
    }
  })

  it("hides sensitive PII fields and Cập nhật button in StudentMilestoneCard when user is grader", () => {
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
    mockUseStudentProgressQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        points: [],
        studentTracking: {
          phone: "0901234567",
          parentPhone: "0987654321",
          targetBand: 7.0,
          examDate: "2026-12-20T00:00:00Z",
          daysToExam: 14,
          isExamWithinTwoMonths: true,
          tuitionFee: "12.000.000đ",
          academicNotes: "Ghi chú nội bộ",
          milestoneTests: [],
        },
      },
      refetch: vi.fn(),
    })

    render(<StudentProgressSheet student={sampleStudent} onClose={vi.fn()} />)

    expect(screen.getByText("Band 7.0")).toBeTruthy()
    expect(screen.queryByRole("button", { name: /Cập nhật/i })).toBeNull()
    expect(screen.queryByText("0901234567")).toBeNull()
    expect(screen.queryByText("0987654321")).toBeNull()
    expect(screen.queryByText("12.000.000đ")).toBeNull()
    expect(screen.queryByText(/Ghi chú nội bộ/)).toBeNull()
  })

  it("shows sensitive tracking fields and Cập nhật button in StudentMilestoneCard for full teacher", () => {
    useAuthStore.setState({
      user: {
        id: "teacher-1",
        email: "teacher@example.com",
        fullName: "Giáo viên Bình",
        role: "teacher",
        status: "active",
        teacherProfile: { mode: "full" },
      } as unknown as ReturnType<typeof useAuthStore.getState>["user"],
    })
    mockUseStudentProgressQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        points: [],
        studentTracking: {
          phone: "0901234567",
          parentPhone: "0987654321",
          targetBand: 7.0,
          examDate: "2026-12-20T00:00:00Z",
          daysToExam: 14,
          isExamWithinTwoMonths: true,
          tuitionFee: "12.000.000đ",
          academicNotes: "Ghi chú học vụ",
          milestoneTests: [],
        },
      },
      refetch: vi.fn(),
    })

    render(<StudentProgressSheet student={sampleStudent} onClose={vi.fn()} />)

    expect(screen.getByRole("button", { name: /Cập nhật/i })).toBeTruthy()
    expect(screen.getByText("0901234567")).toBeTruthy()
    expect(screen.getByText("0987654321")).toBeTruthy()
    expect(screen.getByText("12.000.000đ")).toBeTruthy()
    expect(screen.getByText(/Ghi chú học vụ/)).toBeTruthy()
  })
})
