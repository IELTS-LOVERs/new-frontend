import * as React from "react"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { StudentProgressAnalytics } from "@/lib/api/types"
import { useAuthStore } from "@/stores/auth.store"
import { StudentProgressView } from "./student-progress-view"

const mockUseMyAttemptsQuery = vi.fn()

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("nuqs", () => ({
  parseAsInteger: {
    withDefault: (def: number) => ({ defaultValue: def }),
  },
  parseAsString: {
    withDefault: (def: string) => ({ defaultValue: def }),
  },
  useQueryState: (_key: string, parser: { defaultValue: string | number }) => [
    parser.defaultValue,
    vi.fn(),
  ],
}))

vi.mock("@/hooks/use-attempts", () => ({
  useMyAttemptsQuery: (...args: unknown[]) => mockUseMyAttemptsQuery(...args),
}))

vi.mock("@/components/shared/charts", () => ({
  AreaTrendChart: ({ series }: { series: Array<{ id: string; label: string }> }) => (
    <div data-testid="area-trend-chart">
      {series.map((s) => s.label).join("|")}
    </div>
  ),
  SkillBarsChart: () => <div data-testid="skill-bars-chart" />,
}))

vi.mock("@/features/practice/components/practice-heatmap", () => ({
  PracticeHeatmap: () => <div data-testid="practice-heatmap" />,
}))

const emptyAnalytics: StudentProgressAnalytics = {
  studentId: "stu-1",
  student: {
    id: "stu-1",
    fullName: "Minh Anh",
    email: "minhanh@example.com",
  },
  targetBand: 7.0,
  deltaFromTarget: null,
  latest: { overall: null, listening: null, reading: null, writing: null },
  points: [],
}

const populatedAnalytics: StudentProgressAnalytics = {
  ...emptyAnalytics,
  deltaFromTarget: -0.5,
  latest: { overall: 6.5, listening: 7.0, reading: 6.5, writing: 6.0 },
  points: [
    {
      attemptId: "att-1",
      examId: "ex-1",
      examTitle: "Cambridge 19 Test 1",
      submittedAt: "2026-11-10T10:00:00Z",
      listening: 7.0,
      reading: 6.5,
      writing: 6.0,
      overall: 6.5,
      examKind: "mock",
    },
  ],
}

beforeEach(() => {
  mockUseMyAttemptsQuery.mockReset()
  mockUseMyAttemptsQuery.mockReturnValue({
    isLoading: false,
    error: null,
    refetch: vi.fn(),
    data: { items: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 1 } },
  })
})

afterEach(() => {
  useAuthStore.setState({ user: null, accessToken: null, isAuthenticated: false })
  cleanup()
})

describe("StudentProgressView", () => {
  it("renders /student/practice and /student/exams CTAs in empty state and header for student viewer", () => {
    render(
      <StudentProgressView
        analytics={emptyAnalytics}
        isLoading={false}
        error={null}
        onRetry={vi.fn()}
        viewer="student"
      />
    )

    const practiceHeaderLink = screen.getByRole("link", { name: "Kho tự luyện" })
    const practiceEmptyLink = screen.getByRole("link", {
      name: "Luyện tập theo kỹ năng",
    })
    const examsHeaderLink = screen.getByRole("link", { name: "Bài thi được giao" })
    const examsEmptyLink = screen.getByRole("link", {
      name: "Xem bài thi được giao",
    })

    expect(practiceHeaderLink.getAttribute("href")).toBe("/student/practice")
    expect(practiceEmptyLink.getAttribute("href")).toBe("/student/practice")
    expect(examsHeaderLink.getAttribute("href")).toBe("/student/exams")
    expect(examsEmptyLink.getAttribute("href")).toBe("/student/exams")
  })

  it("renders AreaTrendChart with KPI tabs and SkillBarsChart when points exist", () => {
    render(
      <StudentProgressView
        analytics={populatedAnalytics}
        heatmap={{
          range: { from: "2026-06-01", to: "2026-11-27", timezone: "Asia/Ho_Chi_Minh" },
          days: [],
          streak: { current: 4, longest: 9 },
        }}
        isLoading={false}
        error={null}
        onRetry={vi.fn()}
        viewer="student"
      />
    )

    expect(screen.getByTestId("area-trend-chart").textContent).toBe(
      "Tổng điểm Band|Listening|Reading|Writing"
    )
    expect(screen.getByTestId("skill-bars-chart")).toBeTruthy()
    expect(screen.getByText(/Chuỗi 4 ngày/)).toBeTruthy()
  })

  it("automatically shows Speaking tab in AreaTrendChart when speakingEvaluations has >= 1 record", () => {
    render(
      <StudentProgressView
        analytics={{
          ...populatedAnalytics,
          speakingEvaluations: [
            {
              id: "spk-1",
              evaluatedAt: "2026-11-15T10:00:00Z",
              criteria: { fc: 6.5, lr: 6.5, gra: 6.0, p: 6.5 },
              overallBand: 6.5,
              sessionLabel: "Mock Speaking 1",
            },
          ],
        }}
        isLoading={false}
        error={null}
        onRetry={vi.fn()}
        viewer="student"
      />
    )

    expect(screen.getByTestId("area-trend-chart").textContent).toBe(
      "Tổng điểm Band|Listening|Reading|Writing|Speaking"
    )
  })

  it("hides student CTAs and preserves backHref when viewer === 'teacher'", () => {
    render(
      <StudentProgressView
        analytics={populatedAnalytics}
        isLoading={false}
        error={null}
        onRetry={vi.fn()}
        viewer="teacher"
        backHref="/teacher/students"
        backLabel="Danh sách học viên"
      />
    )

    expect(screen.queryByRole("link", { name: /Kho tự luyện/i })).toBeNull()
    expect(
      screen.queryByRole("link", { name: /Luyện tập theo kỹ năng/i })
    ).toBeNull()
    const backLinks = screen.getAllByRole("link", { name: /Danh sách học viên/i })
    expect(backLinks.some((l) => l.getAttribute("href") === "/teacher/students")).toBe(
      true
    )
    expect(mockUseMyAttemptsQuery).not.toHaveBeenCalled()
  })

  it("preserves backHref when viewer === 'admin'", () => {
    render(
      <StudentProgressView
        analytics={populatedAnalytics}
        isLoading={false}
        error={null}
        onRetry={vi.fn()}
        viewer="admin"
        backHref="/admin/users"
        backLabel="Quay lại người dùng"
      />
    )

    const backLinks = screen.getAllByRole("link", { name: /Quay lại người dùng/i })
    expect(backLinks.some((l) => l.getAttribute("href") === "/admin/users")).toBe(
      true
    )
    expect(mockUseMyAttemptsQuery).not.toHaveBeenCalled()
  })

  it("hides sensitive PII fields and Cập nhật button in StudentMilestoneCard when logged in as grader", () => {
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

    render(
      <StudentProgressView
        analytics={{
          ...populatedAnalytics,
          studentTracking: {
            phone: "0901234567",
            parentPhone: "0987654321",
            classLevelLabel: "IELTS 6.5+",
            targetBand: 7.0,
            examDate: "2026-12-20T00:00:00Z",
            daysToExam: 14,
            isExamWithinTwoMonths: true,
            tuitionFee: "12.000.000đ",
            academicNotes: "Ghi chú nội bộ cần ẩn",
            milestoneTests: [],
          },
        }}
        isLoading={false}
        error={null}
        onRetry={vi.fn()}
        viewer="teacher"
        backHref="/teacher/classes"
        backLabel="Quay lại lớp học"
      />
    )

    expect(screen.getByText("Band 7.0")).toBeTruthy()
    expect(screen.queryByRole("button", { name: /Cập nhật/i })).toBeNull()
    expect(screen.queryByText("0901234567")).toBeNull()
    expect(screen.queryByText("0987654321")).toBeNull()
    expect(screen.queryByText("12.000.000đ")).toBeNull()
    expect(screen.queryByText(/Ghi chú nội bộ cần ẩn/)).toBeNull()
  })

  it("shows sensitive tracking fields and Cập nhật button for full teacher", () => {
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

    render(
      <StudentProgressView
        analytics={{
          ...populatedAnalytics,
          studentTracking: {
            phone: "0901234567",
            parentPhone: "0987654321",
            classLevelLabel: "IELTS 6.5+",
            targetBand: 7.0,
            examDate: "2026-12-20T00:00:00Z",
            daysToExam: 14,
            isExamWithinTwoMonths: true,
            tuitionFee: "12.000.000đ",
            academicNotes: "Ghi chú học vụ",
            milestoneTests: [],
          },
        }}
        isLoading={false}
        error={null}
        onRetry={vi.fn()}
        viewer="teacher"
        backHref="/teacher/classes"
        backLabel="Quay lại lớp học"
      />
    )

    expect(screen.getByRole("button", { name: /Cập nhật/i })).toBeTruthy()
    expect(screen.getByText("0901234567")).toBeTruthy()
    expect(screen.getByText("0987654321")).toBeTruthy()
    expect(screen.getByText("12.000.000đ")).toBeTruthy()
    expect(screen.getByText(/Ghi chú học vụ/)).toBeTruthy()
  })

  it("shows sensitive tracking fields and Cập nhật button for admin", () => {
    useAuthStore.setState({
      user: {
        id: "admin-1",
        email: "admin@example.com",
        fullName: "Admin",
        role: "admin",
        status: "active",
      } as unknown as ReturnType<typeof useAuthStore.getState>["user"],
    })

    render(
      <StudentProgressView
        analytics={{
          ...populatedAnalytics,
          studentTracking: {
            phone: "0901234567",
            parentPhone: "0987654321",
            classLevelLabel: "IELTS 6.5+",
            targetBand: 7.0,
            examDate: "2026-12-20T00:00:00Z",
            daysToExam: 14,
            isExamWithinTwoMonths: true,
            tuitionFee: "12.000.000đ",
            academicNotes: "Ghi chú admin",
            milestoneTests: [],
          },
        }}
        isLoading={false}
        error={null}
        onRetry={vi.fn()}
        viewer="admin"
        backHref="/admin/users"
        backLabel="Quay lại người dùng"
      />
    )

    expect(screen.getByRole("button", { name: /Cập nhật/i })).toBeTruthy()
    expect(screen.getByText("0901234567")).toBeTruthy()
    expect(screen.getByText("0987654321")).toBeTruthy()
    expect(screen.getByText("12.000.000đ")).toBeTruthy()
    expect(screen.getByText(/Ghi chú admin/)).toBeTruthy()
  })
})
