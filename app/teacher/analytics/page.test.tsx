import * as React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import TeacherAnalyticsPage from "./page"
import { useClassesQuery, useClassDetailQuery } from "@/hooks/use-classes"
import { useExamsQuery } from "@/hooks/use-exams"
import { useClassAnalyticsQuery, useExamAnalyticsQuery } from "@/hooks/use-analytics"
import type { ClassAnalytics, ClassDetail, ClassRosterStudent, ClassSummary, ExamAnalytics } from "@/lib/api/types"

const queryStore = new Map<string, string | null>()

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
  parseAsStringLiteral: () => ({
    withDefault: (fallback: string) => ({ defaultValue: fallback }),
  }),
  useQueryState: (key: string, parser?: { defaultValue?: string }) => {
    const initial = queryStore.has(key)
      ? (queryStore.get(key) ?? parser?.defaultValue ?? null)
      : (parser?.defaultValue ?? null)
    const [val, setVal] = React.useState<string | null>(initial)
    const setter = React.useCallback(
      (next: string | null) => {
        const resolved = next ?? parser?.defaultValue ?? null
        queryStore.set(key, next)
        setVal(resolved)
        return Promise.resolve(new URLSearchParams())
      },
      [key, parser?.defaultValue]
    )
    return [val, setter] as const
  },
}))

vi.mock("@/hooks/use-classes", () => ({
  useClassesQuery: vi.fn(),
  useClassDetailQuery: vi.fn(),
}))

vi.mock("@/hooks/use-exams", () => ({
  useExamsQuery: vi.fn(),
}))

vi.mock("@/hooks/use-analytics", () => ({
  useClassAnalyticsQuery: vi.fn(),
  useExamAnalyticsQuery: vi.fn(),
}))

vi.mock("@/components/shared/charts", () => ({
  BarChart: () => <div data-testid="bar-chart" />,
  HBarChart: () => <div data-testid="hbar-chart" />,
  RadarChart: () => <div data-testid="radar-chart" />,
}))

vi.mock("@/features/analytics/components/student-progress-sheet", () => ({
  StudentProgressSheet: ({
    student,
    onClose,
  }: {
    student: ClassRosterStudent | null
    onClose: () => void
  }) =>
    student ? (
      <div data-testid="student-progress-sheet" data-student-id={student.id}>
        <span>{student.fullName}</span>
        <button type="button" onClick={onClose}>
          Đóng sheet
        </button>
      </div>
    ) : null,
}))

const SAMPLE_CLASSES: ClassSummary[] = [
  {
    id: "class-1",
    name: "IELTS 6.5",
    code: "CLS01",
    studentsCount: 2,
    assignmentsCount: 1,
  },
]

const SAMPLE_CLASS_DETAIL: ClassDetail = {
  id: "class-1",
  name: "IELTS 6.5",
  code: "CLS01",
  studentsCount: 2,
  students: [
    { id: "st-1", fullName: "Nguyen A", email: "a@example.com", targetBand: 6.5 },
    { id: "st-2", fullName: "Tran B", email: "b@example.com", targetBand: 7.0 },
  ],
}

const SAMPLE_CLASS_ANALYTICS: ClassAnalytics = {
  classId: "class-1",
  className: "IELTS 6.5",
  studentsCount: 2,
  average: { listening: 6.5, reading: 6.5, writing: 6.0, overall: 6.5 },
  needSupport: [{ studentId: "st-1", fullName: "Nguyen A", overall: 5.0 }],
  students: [
    {
      student: { id: "st-1", fullName: "Nguyen A", email: "a@example.com" },
      attempts: 2,
      listening: 5.0,
      reading: 5.0,
      writing: 5.0,
      overall: 5.0,
    },
    {
      student: { id: "st-2", fullName: "Tran B", email: "b@example.com" },
      attempts: 2,
      listening: 7.5,
      reading: 7.5,
      writing: 7.0,
      overall: 7.5,
    },
  ],
}

const SAMPLE_EXAM_ANALYTICS: ExamAnalytics = {
  examId: "exam-1",
  examTitle: "Cambridge 19 Test 1",
  attemptCount: 12,
  averageBand: 6.5,
  bandDistribution: [{ band: "6.5", count: 5 }],
  sectionAccuracy: [{ label: "Section 1", skill: "listening", accuracy: 78 }],
  hardestQuestions: [{ questionId: "q-1", prompt: "What is X?", skill: "reading", part: 2, accuracy: 35 }],
}

describe("TeacherAnalyticsPage (/teacher/analytics)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    queryStore.clear()

    vi.mocked(useClassesQuery).mockReturnValue({
      data: SAMPLE_CLASSES,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useClassesQuery>)

    vi.mocked(useClassDetailQuery).mockReturnValue({
      data: SAMPLE_CLASS_DETAIL,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useClassDetailQuery>)

    vi.mocked(useClassAnalyticsQuery).mockReturnValue({
      data: SAMPLE_CLASS_ANALYTICS,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useClassAnalyticsQuery>)

    vi.mocked(useExamsQuery).mockReturnValue({
      data: { items: [{ id: "exam-1", title: "Cambridge 19 Test 1" }] },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useExamsQuery>)

    vi.mocked(useExamAnalyticsQuery).mockReturnValue({
      data: SAMPLE_EXAM_ANALYTICS,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useExamAnalyticsQuery>)
  })

  afterEach(() => {
    cleanup()
  })

  it("khi view='class', hiển thị link 'Báo cáo tuần' tới /teacher/classes/class-1/reports và nối needSupport sang sheet + trang tiến độ", () => {
    render(<TeacherAnalyticsPage />)

    const reportLink = screen.getByRole("link", { name: /Báo cáo tuần/i })
    expect(reportLink.getAttribute("href")).toBe("/teacher/classes/class-1/reports")

    const progressLinks = screen.getAllByRole("link", { name: "Xem tiến độ" })
    expect(
      progressLinks.some((el) => el.getAttribute("href") === "/teacher/students/st-1/progress")
    ).toBe(true)

    fireEvent.click(screen.getByRole("button", { name: "Xem nhanh" }))
    const sheet = screen.getByTestId("student-progress-sheet")
    expect(sheet.getAttribute("data-student-id")).toBe("st-1")
  })

  it("khi chuyển sang view='exam', hiển thị link 'Xem đề thi' tới /teacher/exams/exam-1", () => {
    queryStore.set("view", "exam")
    render(<TeacherAnalyticsPage />)

    const examLink = screen.getByRole("link", { name: /Xem đề thi/i })
    expect(examLink.getAttribute("href")).toBe("/teacher/exams/exam-1")
  })

  it("hiển thị QueryError kèm nút Thử lại khi classesQuery lỗi thay vì empty state giả", () => {
    const refetchClasses = vi.fn()
    vi.mocked(useClassesQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error("Failed"),
      refetch: refetchClasses,
    } as unknown as ReturnType<typeof useClassesQuery>)
    vi.mocked(useClassAnalyticsQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useClassAnalyticsQuery>)

    render(<TeacherAnalyticsPage />)

    expect(screen.getByText("Không tải được dữ liệu")).toBeTruthy()
    expect(screen.queryByText("Chưa có dữ liệu thống kê")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }))
    expect(refetchClasses).toHaveBeenCalledTimes(1)
  })
})
